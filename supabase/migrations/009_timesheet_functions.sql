-- 009_timesheet_functions: the only ways a timesheet changes state, plus create_placement().
-- Each function checks the caller and the current status, writes a timesheet_events row (or an
-- audit_log row through the table triggers) and raises a clear error otherwise.
-- "Server" below means code using the secret key: it has no auth.uid() and is trusted.

-- Raise unless the caller is a manager (or trusted server code).
create or replace function public.assert_manager()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not public.is_manager() then
    raise exception 'Only a manager can do this.' using errcode = 'insufficient_privilege';
  end if;
end;
$$;

-- Lock and return a timesheet, or raise if it does not exist.
create or replace function public.lock_timesheet(p_timesheet_id uuid)
returns public.timesheets
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ts public.timesheets%rowtype;
begin
  select * into v_ts from public.timesheets where id = p_timesheet_id for update;
  if not found then
    raise exception 'Timesheet not found.' using errcode = 'no_data_found';
  end if;
  return v_ts;
end;
$$;

-- Raise unless the caller is the employee who owns the timesheet (or trusted server code).
create or replace function public.assert_timesheet_owner(p_ts public.timesheets)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and p_ts.staff_id is distinct from public.my_staff_id() then
    raise exception 'You can only change your own timesheets.' using errcode = 'insufficient_privilege';
  end if;
end;
$$;

-- Short label used in notifications: "Ayesha Khan, Pennine Property Lettings, w/c 30 Nov 2026".
create or replace function public.timesheet_label(p_ts public.timesheets)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.full_name || ', ' || c.business_name || ', w/c ' || to_char(p_ts.week_start, 'DD Mon YYYY')
    from public.staff s, public.clients c
   where s.id = p_ts.staff_id and c.id = p_ts.client_id;
$$;

create or replace function public.log_timesheet_event(
  p_timesheet_id uuid,
  p_action public.timesheet_action,
  p_comment text default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.timesheet_events (timesheet_id, action, actor_id, comment, snapshot)
  values (p_timesheet_id, p_action, (select auth.uid()), p_comment, public.timesheet_snapshot(p_timesheet_id));
$$;

-- save_timesheet: owner; draft or rejected. entries = [{"work_date":"2026-11-30","hours":8,"notes":"..."}].
-- Days in the list are inserted or updated; days with 0 hours and no notes, and days left out, are removed.
create or replace function public.save_timesheet(p_timesheet_id uuid, p_entries jsonb, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ts public.timesheets%rowtype;
  v_entry jsonb;
  v_date date;
  v_hours numeric(5,2);
  v_notes text;
  v_dates date[] := '{}';
begin
  v_ts := public.lock_timesheet(p_timesheet_id);
  perform public.assert_timesheet_owner(v_ts);

  if v_ts.status not in ('draft', 'rejected') then
    raise exception 'This timesheet is %, so it cannot be edited.', v_ts.status using errcode = 'check_violation';
  end if;
  if p_entries is null or jsonb_typeof(p_entries) <> 'array' then
    raise exception 'Entries must be a list of days.' using errcode = 'invalid_parameter_value';
  end if;

  for v_entry in select value from jsonb_array_elements(p_entries) loop
    v_date := (v_entry ->> 'work_date')::date;
    v_hours := coalesce(nullif(v_entry ->> 'hours', '')::numeric, 0);
    v_notes := nullif(trim(coalesce(v_entry ->> 'notes', '')), '');

    if v_date is null then
      raise exception 'Every entry needs a work_date.' using errcode = 'invalid_parameter_value';
    end if;
    if v_date = any(v_dates) then
      raise exception '% appears more than once.', to_char(v_date, 'DD Mon YYYY') using errcode = 'invalid_parameter_value';
    end if;
    v_dates := v_dates || v_date;

    if v_hours = 0 and v_notes is null then
      delete from public.timesheet_entries where timesheet_id = p_timesheet_id and work_date = v_date;
    else
      insert into public.timesheet_entries (timesheet_id, work_date, hours, notes)
      values (p_timesheet_id, v_date, v_hours, v_notes)
      on conflict (timesheet_id, work_date)
      do update set hours = excluded.hours, notes = excluded.notes;
    end if;
  end loop;

  delete from public.timesheet_entries
   where timesheet_id = p_timesheet_id
     and not (work_date = any(v_dates));

  update public.timesheets
     set employee_note = nullif(trim(coalesce(p_note, '')), '')
   where id = p_timesheet_id;

  perform public.log_timesheet_event(p_timesheet_id, 'saved');
end;
$$;

-- submit_timesheet: owner; draft or rejected -> submitted. Tells every manager.
create or replace function public.submit_timesheet(p_timesheet_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ts public.timesheets%rowtype;
  v_label text;
begin
  v_ts := public.lock_timesheet(p_timesheet_id);
  perform public.assert_timesheet_owner(v_ts);

  if v_ts.status not in ('draft', 'rejected') then
    raise exception 'This timesheet is already %.', v_ts.status using errcode = 'check_violation';
  end if;

  update public.timesheets
     set status = 'submitted',
         submitted_at = now(),
         submission_count = submission_count + 1
   where id = p_timesheet_id
  returning * into v_ts;

  perform public.log_timesheet_event(p_timesheet_id, 'submitted');

  v_label := public.timesheet_label(v_ts);
  perform public.notify_managers(
    'timesheet_submitted',
    'Timesheet submitted: ' || v_label,
    v_label || ': ' || v_ts.total_hours || ' hours submitted for approval'
      || case when v_ts.submission_count > 1 then ' (resubmitted after changes).' else '.' end,
    '/timesheets?timesheet=' || p_timesheet_id,
    'timesheets', p_timesheet_id);
end;
$$;

-- approve_timesheet: manager; submitted -> approved. Tells the employee.
create or replace function public.approve_timesheet(p_timesheet_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ts public.timesheets%rowtype;
begin
  perform public.assert_manager();
  v_ts := public.lock_timesheet(p_timesheet_id);

  if (select auth.uid()) is not null and v_ts.staff_id = public.my_staff_id() then
    raise exception 'You cannot approve your own timesheet.' using errcode = 'insufficient_privilege';
  end if;
  if v_ts.status <> 'submitted' then
    raise exception 'Only a submitted timesheet can be approved. This one is %.', v_ts.status using errcode = 'check_violation';
  end if;

  update public.timesheets
     set status = 'approved', approved_at = now(), approved_by = (select auth.uid())
   where id = p_timesheet_id
  returning * into v_ts;

  perform public.log_timesheet_event(p_timesheet_id, 'approved');
  perform public.notify_staff(
    v_ts.staff_id, 'timesheet_approved',
    'Timesheet approved: w/c ' || to_char(v_ts.week_start, 'DD Mon YYYY'),
    'Your timesheet for ' || public.timesheet_label(v_ts) || ' was approved: ' || v_ts.total_hours || ' hours.',
    '/me/timesheets/' || p_timesheet_id, 'timesheets', p_timesheet_id);
end;
$$;

-- reject_timesheet: manager; reason required; submitted -> rejected. Tells the employee why.
create or replace function public.reject_timesheet(p_timesheet_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ts public.timesheets%rowtype;
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  perform public.assert_manager();
  if v_reason is null then
    raise exception 'Give a reason so the employee knows what to fix.' using errcode = 'invalid_parameter_value';
  end if;
  v_ts := public.lock_timesheet(p_timesheet_id);

  if (select auth.uid()) is not null and v_ts.staff_id = public.my_staff_id() then
    raise exception 'You cannot reject your own timesheet.' using errcode = 'insufficient_privilege';
  end if;
  if v_ts.status <> 'submitted' then
    raise exception 'Only a submitted timesheet can be rejected. This one is %.', v_ts.status using errcode = 'check_violation';
  end if;

  update public.timesheets
     set status = 'rejected', rejected_at = now(), rejected_by = (select auth.uid()), rejection_reason = v_reason
   where id = p_timesheet_id
  returning * into v_ts;

  perform public.log_timesheet_event(p_timesheet_id, 'rejected', v_reason);
  perform public.notify_staff(
    v_ts.staff_id, 'timesheet_rejected',
    'Timesheet returned: w/c ' || to_char(v_ts.week_start, 'DD Mon YYYY'),
    'Your timesheet for ' || public.timesheet_label(v_ts) || ' was returned. Reason: ' || v_reason
      || ' Please correct it and submit it again.',
    '/me/timesheets/' || p_timesheet_id, 'timesheets', p_timesheet_id);
end;
$$;

-- reopen_timesheet: manager; approved -> rejected, only if none of its hours are invoiced or paid.
create or replace function public.reopen_timesheet(p_timesheet_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ts public.timesheets%rowtype;
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  perform public.assert_manager();
  if v_reason is null then
    raise exception 'Give a reason for reopening this timesheet.' using errcode = 'invalid_parameter_value';
  end if;
  v_ts := public.lock_timesheet(p_timesheet_id);

  if v_ts.status <> 'approved' then
    raise exception 'Only an approved timesheet can be reopened. This one is %.', v_ts.status using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.timesheet_entries e
              where e.timesheet_id = p_timesheet_id
                and (e.invoice_line_id is not null or e.payroll_line_id is not null)) then
    raise exception 'These hours are already on an invoice or a payroll run, so the timesheet cannot be reopened.'
      using errcode = 'check_violation';
  end if;

  update public.timesheets
     set status = 'rejected', approved_at = null, approved_by = null,
         rejected_at = now(), rejected_by = (select auth.uid()), rejection_reason = v_reason
   where id = p_timesheet_id
  returning * into v_ts;

  perform public.log_timesheet_event(p_timesheet_id, 'reopened', v_reason);
  perform public.notify_staff(
    v_ts.staff_id, 'timesheet_rejected',
    'Timesheet reopened: w/c ' || to_char(v_ts.week_start, 'DD Mon YYYY'),
    'Your approved timesheet for ' || public.timesheet_label(v_ts) || ' was reopened. Reason: ' || v_reason
      || ' Please correct it and submit it again.',
    '/me/timesheets/' || p_timesheet_id, 'timesheets', p_timesheet_id);
end;
$$;

-- create_placement: manager; the placement and its billing row together, in one transaction.
create or replace function public.create_placement(
  p_staff_id uuid,
  p_client_id uuid,
  p_role_title text,
  p_start_date date,
  p_expected_weekly_hours numeric,
  p_billing_type public.billing_type,
  p_hourly_bill_rate numeric default null,
  p_fixed_bill_amount numeric default null,
  p_end_date date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_staff public.staff%rowtype;
  v_client public.clients%rowtype;
  v_id uuid;
begin
  perform public.assert_manager();

  select * into v_staff from public.staff where id = p_staff_id;
  if not found then
    raise exception 'Staff member not found.' using errcode = 'no_data_found';
  end if;
  if v_staff.employment_status = 'ended' then
    raise exception '% has left, so they cannot be placed.', v_staff.full_name using errcode = 'check_violation';
  end if;

  select * into v_client from public.clients where id = p_client_id;
  if not found then
    raise exception 'Client not found.' using errcode = 'no_data_found';
  end if;
  if v_client.status = 'ended' then
    raise exception '% is no longer a client.', v_client.business_name using errcode = 'check_violation';
  end if;

  if nullif(trim(coalesce(p_role_title, '')), '') is null then
    raise exception 'Enter a role title.' using errcode = 'invalid_parameter_value';
  end if;

  insert into public.placements (staff_id, client_id, role_title, status, start_date, end_date, expected_weekly_hours)
  values (p_staff_id, p_client_id, trim(p_role_title), 'active', p_start_date, p_end_date, p_expected_weekly_hours)
  returning id into v_id;

  insert into public.placement_billing (placement_id, billing_type, hourly_bill_rate, fixed_bill_amount)
  values (
    v_id,
    p_billing_type,
    case when p_billing_type = 'hourly' then p_hourly_bill_rate end,
    case when p_billing_type = 'fixed' then p_fixed_bill_amount end
  );

  return v_id;
end;
$$;
