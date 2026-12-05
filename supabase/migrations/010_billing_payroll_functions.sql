-- 010_billing_payroll_functions: invoices, payments and payroll. Every money write goes through
-- these security definer functions; the tables themselves are read-only for signed-in users.

-- "01 Nov to 30 Nov 2026" (or "29 Dec 2025 to 04 Jan 2026" across a year end).
create or replace function public.format_period(p_start date, p_end date)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when extract(year from p_start) = extract(year from p_end)
      then to_char(p_start, 'DD Mon') || ' to ' || to_char(p_end, 'DD Mon YYYY')
    else to_char(p_start, 'DD Mon YYYY') || ' to ' || to_char(p_end, 'DD Mon YYYY')
  end;
$$;

-- Raise unless the caller is a signed-in manager (for actions that must record who did them).
create or replace function public.assert_signed_in_manager()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not public.is_manager() then
    raise exception 'Only a signed-in manager can do this.' using errcode = 'insufficient_privilege';
  end if;
  return v_uid;
end;
$$;

-- generate_invoice: manager or server. Builds one draft invoice for a client and period.
--   Hourly placements: approved hours in the period not yet invoiced x the current hourly bill rate,
--   plus a separate "late-approved hours" line for earlier approved hours never invoiced.
--   Fixed placements active in the period: one fixed_fee line.
-- Marks every billed entry with its invoice line. Returns null when there is nothing to bill.
create or replace function public.generate_invoice(p_client_id uuid, p_period_start date, p_period_end date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_client public.clients%rowtype;
  v_existing text;
  v_vat_rate numeric(5,2);
  v_invoice_id uuid;
  v_line_id uuid;
  v_pl record;
  v_hours numeric(7,2);
  v_first date;
  v_last date;
  v_subtotal numeric(12,2);
  v_vat numeric(12,2);
begin
  perform public.assert_manager();

  if p_period_start is null or p_period_end is null or p_period_end < p_period_start then
    raise exception 'The period end must be on or after the period start.' using errcode = 'invalid_parameter_value';
  end if;

  -- Lock the client so two runs for the same client cannot overlap.
  select * into v_client from public.clients where id = p_client_id for update;
  if not found then
    raise exception 'Client not found.' using errcode = 'no_data_found';
  end if;

  select invoice_number into v_existing
    from public.invoices
   where client_id = p_client_id and period_start = p_period_start and period_end = p_period_end
     and status <> 'cancelled';
  if found then
    raise exception '% has already been invoiced for %: %.', v_client.business_name,
      public.format_period(p_period_start, p_period_end), v_existing using errcode = 'unique_violation';
  end if;

  -- Nothing to bill: no invoice, and no invoice number used up.
  if not exists (
       select 1
         from public.approved_hours ah
         join public.placement_billing b on b.placement_id = ah.placement_id
        where ah.client_id = p_client_id and b.billing_type = 'hourly'
          and ah.invoice_line_id is null and ah.hours > 0 and ah.work_date <= p_period_end)
     and not exists (
       select 1
         from public.placements p
         join public.placement_billing b on b.placement_id = p.id
        where p.client_id = p_client_id and b.billing_type = 'fixed'
          and p.start_date <= p_period_end and (p.end_date is null or p.end_date >= p_period_start)) then
    return null;
  end if;

  select vat_rate into v_vat_rate from public.settings where id = 1;

  insert into public.invoices (client_id, period_start, period_end, status, vat_rate, created_by)
  values (p_client_id, p_period_start, p_period_end, 'draft', v_vat_rate,
          (select p.id from public.profiles p where p.id = (select auth.uid())))
  returning id into v_invoice_id;

  for v_pl in
    select p.id, p.staff_id, p.role_title, p.start_date, p.end_date,
           b.billing_type, b.hourly_bill_rate, b.fixed_bill_amount, s.full_name
      from public.placements p
      join public.placement_billing b on b.placement_id = p.id
      join public.staff s on s.id = p.staff_id
     where p.client_id = p_client_id
     order by s.full_name, p.start_date
  loop
    if v_pl.billing_type = 'hourly' then
      -- Hours in the period.
      select coalesce(sum(ah.hours), 0) into v_hours
        from public.approved_hours ah
       where ah.placement_id = v_pl.id and ah.invoice_line_id is null
         and ah.work_date between p_period_start and p_period_end;

      if v_hours > 0 then
        insert into public.invoice_lines (invoice_id, placement_id, staff_id, line_type, description, hours, rate, amount,
                                          period_start, period_end)
        values (v_invoice_id, v_pl.id, v_pl.staff_id, 'hours',
                v_pl.full_name || ', ' || v_pl.role_title || ', ' || public.format_period(p_period_start, p_period_end),
                v_hours, v_pl.hourly_bill_rate, round(v_hours * v_pl.hourly_bill_rate, 2),
                p_period_start, p_period_end)
        returning id into v_line_id;

        update public.timesheet_entries e
           set invoice_line_id = v_line_id
         where e.id in (select ah.entry_id from public.approved_hours ah
                         where ah.placement_id = v_pl.id and ah.invoice_line_id is null
                           and ah.work_date between p_period_start and p_period_end);
      end if;

      -- Earlier hours approved late and never invoiced.
      select coalesce(sum(ah.hours), 0), min(ah.work_date), max(ah.work_date) into v_hours, v_first, v_last
        from public.approved_hours ah
       where ah.placement_id = v_pl.id and ah.invoice_line_id is null
         and ah.work_date < p_period_start;

      if v_hours > 0 then
        insert into public.invoice_lines (invoice_id, placement_id, staff_id, line_type, description, hours, rate, amount,
                                          period_start, period_end)
        values (v_invoice_id, v_pl.id, v_pl.staff_id, 'hours',
                v_pl.full_name || ', ' || v_pl.role_title || ', late-approved hours, ' || public.format_period(v_first, v_last),
                v_hours, v_pl.hourly_bill_rate, round(v_hours * v_pl.hourly_bill_rate, 2),
                v_first, v_last)
        returning id into v_line_id;

        update public.timesheet_entries e
           set invoice_line_id = v_line_id
         where e.id in (select ah.entry_id from public.approved_hours ah
                         where ah.placement_id = v_pl.id and ah.invoice_line_id is null
                           and ah.work_date < p_period_start);
      end if;

    elsif v_pl.start_date <= p_period_end and (v_pl.end_date is null or v_pl.end_date >= p_period_start) then
      insert into public.invoice_lines (invoice_id, placement_id, staff_id, line_type, description, hours, rate, amount,
                                        period_start, period_end)
      values (v_invoice_id, v_pl.id, v_pl.staff_id, 'fixed_fee',
              v_pl.full_name || ', ' || v_pl.role_title || ', fixed fee, ' || public.format_period(p_period_start, p_period_end),
              null, null, v_pl.fixed_bill_amount, p_period_start, p_period_end);
    end if;
  end loop;

  if not exists (select 1 from public.invoice_lines l where l.invoice_id = v_invoice_id) then
    delete from public.invoices where id = v_invoice_id;
    return null;
  end if;

  select coalesce(sum(l.amount), 0) into v_subtotal from public.invoice_lines l where l.invoice_id = v_invoice_id;
  v_vat := round(v_subtotal * v_vat_rate / 100, 2);

  update public.invoices
     set subtotal = v_subtotal, vat_amount = v_vat, total = v_subtotal + v_vat
   where id = v_invoice_id;

  return v_invoice_id;
end;
$$;

-- record_manual_payment: signed-in manager. A bank transfer (or other) payment, labelled "Manually recorded".
create or replace function public.record_manual_payment(
  p_invoice_id uuid,
  p_amount numeric,
  p_paid_on date,
  p_method public.payment_method,
  p_reference text default null,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.assert_signed_in_manager();
  v_inv public.invoices%rowtype;
  v_id uuid;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Enter an amount above £0.00.' using errcode = 'invalid_parameter_value';
  end if;
  if p_amount <> round(p_amount, 2) then
    raise exception 'Enter the amount in pounds and pence (two decimal places at most).' using errcode = 'invalid_parameter_value';
  end if;
  if p_paid_on is null or p_paid_on > public.company_today() then
    raise exception 'Enter the date the money arrived. It cannot be in the future.' using errcode = 'invalid_parameter_value';
  end if;
  if p_method is null then
    raise exception 'Choose how the client paid.' using errcode = 'invalid_parameter_value';
  end if;

  select * into v_inv from public.invoices where id = p_invoice_id;
  if not found then
    raise exception 'Invoice not found.' using errcode = 'no_data_found';
  end if;
  if v_inv.status not in ('sent', 'partially_paid', 'overdue') then
    raise exception 'Invoice % is %, so it cannot take a payment.', v_inv.invoice_number, v_inv.status
      using errcode = 'check_violation';
  end if;
  if p_amount > v_inv.balance_due then
    raise exception 'The balance due on % is £%. Enter that amount or less.', v_inv.invoice_number, v_inv.balance_due
      using errcode = 'check_violation';
  end if;

  insert into public.payments (invoice_id, amount, paid_on, method, reference, source, recorded_by, notes)
  values (p_invoice_id, p_amount, p_paid_on, p_method, nullif(trim(coalesce(p_reference, '')), ''), 'manual', v_uid,
          nullif(trim(coalesce(p_notes, '')), ''))
  returning id into v_id;

  return v_id;
end;
$$;

-- reverse_payment: signed-in manager; reason required. Inserts a matching reversal; the invoice is recalculated.
create or replace function public.reverse_payment(p_payment_id uuid, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.assert_signed_in_manager();
  v_payment public.payments%rowtype;
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_id uuid;
begin
  if v_reason is null then
    raise exception 'Give a reason for reversing this payment.' using errcode = 'invalid_parameter_value';
  end if;

  select * into v_payment from public.payments where id = p_payment_id for update;
  if not found then
    raise exception 'Payment not found.' using errcode = 'no_data_found';
  end if;
  if exists (select 1 from public.payment_reversals r where r.payment_id = p_payment_id) then
    raise exception 'This payment has already been reversed.' using errcode = 'unique_violation';
  end if;

  insert into public.payment_reversals (payment_id, amount, reason, reversed_by)
  values (p_payment_id, v_payment.amount, v_reason, v_uid)
  returning id into v_id;

  return v_id;
end;
$$;

-- cancel_invoice: manager; reason required; only when nothing has been paid.
-- Frees the invoice's hours so they can be billed again. Lines stay as a record.
create or replace function public.cancel_invoice(p_invoice_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.invoices%rowtype;
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  perform public.assert_manager();
  if v_reason is null then
    raise exception 'Give a reason for cancelling this invoice.' using errcode = 'invalid_parameter_value';
  end if;

  select * into v_inv from public.invoices where id = p_invoice_id for update;
  if not found then
    raise exception 'Invoice not found.' using errcode = 'no_data_found';
  end if;
  if v_inv.status = 'cancelled' then
    raise exception 'Invoice % is already cancelled.', v_inv.invoice_number using errcode = 'check_violation';
  end if;
  if v_inv.amount_paid > 0 then
    raise exception 'Invoice % has £% paid against it. Reverse those payments before cancelling it.',
      v_inv.invoice_number, v_inv.amount_paid using errcode = 'check_violation';
  end if;

  update public.invoices
     set status = 'cancelled', cancelled_at = now(), cancel_reason = v_reason
   where id = p_invoice_id;

  update public.timesheet_entries e
     set invoice_line_id = null
   where e.invoice_line_id in (select l.id from public.invoice_lines l where l.invoice_id = p_invoice_id);
end;
$$;

-- generate_payroll_run: manager or server. One draft run for staff paid at this frequency.
--   Hourly staff: approved hours up to the period end not yet on a payroll line x hourly pay rate
--   (this includes earlier hours that were approved late, the same as invoices).
--   Fixed staff employed during the period: their fixed amount (approved hours shown for reference).
-- Marks every paid hourly entry with its payroll line. Returns null when there is nothing to pay.
create or replace function public.generate_payroll_run(
  p_pay_frequency public.pay_frequency,
  p_period_start date,
  p_period_end date
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_run_id uuid;
  v_line_id uuid;
  v_staff record;
  v_hours numeric(7,2);
begin
  perform public.assert_manager();

  if p_pay_frequency is null or p_period_start is null or p_period_end is null or p_period_end < p_period_start then
    raise exception 'Choose a pay frequency and a period whose end is on or after its start.' using errcode = 'invalid_parameter_value';
  end if;

  -- Serialise payroll generation.
  perform pg_advisory_xact_lock(hashtext('generate_payroll_run'));

  if exists (select 1 from public.payroll_runs r
              where r.pay_frequency = p_pay_frequency and r.period_start = p_period_start and r.period_end = p_period_end) then
    raise exception 'A % payroll run for % already exists.', p_pay_frequency, public.format_period(p_period_start, p_period_end)
      using errcode = 'unique_violation';
  end if;

  if not exists (
       select 1 from public.approved_hours ah
         join public.staff s on s.id = ah.staff_id
        where s.pay_frequency = p_pay_frequency and s.pay_type = 'hourly'
          and ah.payroll_line_id is null and ah.hours > 0 and ah.work_date <= p_period_end)
     and not exists (
       select 1 from public.staff s
        where s.pay_frequency = p_pay_frequency and s.pay_type = 'fixed'
          and s.start_date <= p_period_end and (s.end_date is null or s.end_date >= p_period_start)) then
    return null;
  end if;

  insert into public.payroll_runs (pay_frequency, period_start, period_end, status)
  values (p_pay_frequency, p_period_start, p_period_end, 'draft')
  returning id into v_run_id;

  for v_staff in
    select s.* from public.staff s where s.pay_frequency = p_pay_frequency order by s.full_name
  loop
    if v_staff.pay_type = 'hourly' then
      select coalesce(sum(ah.hours), 0) into v_hours
        from public.approved_hours ah
       where ah.staff_id = v_staff.id and ah.payroll_line_id is null and ah.work_date <= p_period_end;

      if v_hours > 0 then
        insert into public.payroll_lines (payroll_run_id, staff_id, pay_type, hourly_rate, approved_hours, gross_amount)
        values (v_run_id, v_staff.id, 'hourly', v_staff.hourly_pay_rate, v_hours, round(v_hours * v_staff.hourly_pay_rate, 2))
        returning id into v_line_id;

        update public.timesheet_entries e
           set payroll_line_id = v_line_id
         where e.id in (select ah.entry_id from public.approved_hours ah
                         where ah.staff_id = v_staff.id and ah.payroll_line_id is null
                           and ah.work_date <= p_period_end);
      end if;

    elsif v_staff.start_date <= p_period_end and (v_staff.end_date is null or v_staff.end_date >= p_period_start) then
      select coalesce(sum(ah.hours), 0) into v_hours
        from public.approved_hours ah
       where ah.staff_id = v_staff.id and ah.work_date between p_period_start and p_period_end;

      insert into public.payroll_lines (payroll_run_id, staff_id, pay_type, fixed_amount, approved_hours, gross_amount)
      values (v_run_id, v_staff.id, 'fixed', v_staff.fixed_pay_amount, v_hours, v_staff.fixed_pay_amount);
    end if;
  end loop;

  if not exists (select 1 from public.payroll_lines l where l.payroll_run_id = v_run_id) then
    delete from public.payroll_runs where id = v_run_id;
    return null;
  end if;

  return v_run_id;
end;
$$;

-- set_payroll_adjustment: manager; draft runs only; a non-zero adjustment needs a note.
create or replace function public.set_payroll_adjustment(p_line_id uuid, p_amount numeric, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  perform public.assert_manager();
  if p_amount is null then
    raise exception 'Enter an adjustment amount (0 to remove it).' using errcode = 'invalid_parameter_value';
  end if;
  if p_amount <> 0 and v_note is null then
    raise exception 'Add a note explaining the adjustment.' using errcode = 'invalid_parameter_value';
  end if;

  update public.payroll_lines
     set adjustment_amount = round(p_amount, 2),
         adjustment_note = case when p_amount = 0 then null else v_note end
   where id = p_line_id;
  if not found then
    raise exception 'Payroll line not found.' using errcode = 'no_data_found';
  end if;
end;
$$;

-- approve_payroll_run: manager; draft -> approved.
create or replace function public.approve_payroll_run(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_run public.payroll_runs%rowtype;
begin
  perform public.assert_manager();
  select * into v_run from public.payroll_runs where id = p_id for update;
  if not found then
    raise exception 'Payroll run not found.' using errcode = 'no_data_found';
  end if;
  if v_run.status <> 'draft' then
    raise exception 'Only a draft payroll run can be approved. This one is %.', v_run.status using errcode = 'check_violation';
  end if;

  update public.payroll_runs
     set status = 'approved', approved_at = now(),
         approved_by = (select p.id from public.profiles p where p.id = (select auth.uid()))
   where id = p_id;
end;
$$;

-- mark_payroll_paid: manager; approved -> paid, with the date paid and the payment reference.
create or replace function public.mark_payroll_paid(p_id uuid, p_paid_on date, p_reference text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_run public.payroll_runs%rowtype;
  v_reference text := nullif(trim(coalesce(p_reference, '')), '');
begin
  perform public.assert_manager();
  if p_paid_on is null or p_paid_on > public.company_today() then
    raise exception 'Enter the date staff were paid. It cannot be in the future.' using errcode = 'invalid_parameter_value';
  end if;
  if v_reference is null then
    raise exception 'Enter the payment reference.' using errcode = 'invalid_parameter_value';
  end if;

  select * into v_run from public.payroll_runs where id = p_id for update;
  if not found then
    raise exception 'Payroll run not found.' using errcode = 'no_data_found';
  end if;
  if v_run.status <> 'approved' then
    raise exception 'Only an approved payroll run can be marked paid. This one is %.', v_run.status using errcode = 'check_violation';
  end if;

  update public.payroll_runs
     set status = 'paid', paid_on = p_paid_on, paid_reference = v_reference,
         marked_paid_by = (select p.id from public.profiles p where p.id = (select auth.uid()))
   where id = p_id;
end;
$$;
