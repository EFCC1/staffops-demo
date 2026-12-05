-- 003_timesheet_tables: timesheets, timesheet_entries, timesheet_events and their guard triggers.
-- The foreign keys from timesheet_entries to invoice_lines and payroll_lines are added in 006,
-- after those tables exist.

-- 3.7 timesheets
create table public.timesheets (
  id uuid primary key default gen_random_uuid(),
  placement_id uuid not null references public.placements(id) on delete restrict,
  staff_id uuid not null references public.staff(id),
  client_id uuid not null references public.clients(id),
  week_start date not null check (extract(isodow from week_start) = 1),
  status public.timesheet_status not null default 'draft',
  total_hours numeric(6,2) not null default 0,
  employee_note text,
  submitted_at timestamptz,
  approved_at timestamptz,
  approved_by uuid references public.profiles(id),
  rejected_at timestamptz,
  rejected_by uuid references public.profiles(id),
  rejection_reason text,
  submission_count smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (placement_id, week_start)
);
create index timesheets_staff_id_idx on public.timesheets (staff_id);
create index timesheets_client_id_idx on public.timesheets (client_id);
create index timesheets_approved_by_idx on public.timesheets (approved_by);
create index timesheets_rejected_by_idx on public.timesheets (rejected_by);
create index timesheets_week_status_idx on public.timesheets (week_start, status);

-- 3.8 timesheet_entries (one row per day worked: the permanent hours record)
create table public.timesheet_entries (
  id uuid primary key default gen_random_uuid(),
  timesheet_id uuid not null references public.timesheets(id) on delete cascade,
  work_date date not null,
  hours numeric(5,2) not null check (hours >= 0 and hours <= 24),
  notes text,
  invoice_line_id uuid,
  payroll_line_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (timesheet_id, work_date)
);
create index timesheet_entries_invoice_line_id_idx on public.timesheet_entries (invoice_line_id);
create index timesheet_entries_payroll_line_id_idx on public.timesheet_entries (payroll_line_id);
create index timesheet_entries_work_date_idx on public.timesheet_entries (work_date);

-- 3.9 timesheet_events (history; never updated or deleted)
create table public.timesheet_events (
  id uuid primary key default gen_random_uuid(),
  timesheet_id uuid not null references public.timesheets(id) on delete cascade,
  action public.timesheet_action not null,
  actor_id uuid references public.profiles(id),
  comment text,
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);
create index timesheet_events_timesheet_id_idx on public.timesheet_events (timesheet_id);
create index timesheet_events_actor_id_idx on public.timesheet_events (actor_id);

-- Snapshot of a timesheet and all its entries, stored with every history event.
create or replace function public.timesheet_snapshot(p_timesheet_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'timesheet', to_jsonb(t),
    'entries', coalesce(
      (select jsonb_agg(to_jsonb(e) order by e.work_date)
         from public.timesheet_entries e
        where e.timesheet_id = t.id),
      '[]'::jsonb)
  )
  from public.timesheets t
  where t.id = p_timesheet_id;
$$;

-- Timesheets: copy staff and client from the placement, and keep placement and week fixed.
create or replace function public.timesheet_set_parties()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_placement public.placements%rowtype;
begin
  if tg_op = 'UPDATE' and (new.placement_id <> old.placement_id or new.week_start <> old.week_start) then
    raise exception 'A timesheet''s placement and week cannot be changed.' using errcode = 'check_violation';
  end if;

  select * into v_placement from public.placements where id = new.placement_id;
  if not found then
    raise exception 'Placement % does not exist.', new.placement_id using errcode = 'foreign_key_violation';
  end if;

  if tg_op = 'INSERT'
     and (new.week_start + 6 < v_placement.start_date
          or (v_placement.end_date is not null and new.week_start > v_placement.end_date)) then
    raise exception 'The week starting % is outside this placement''s dates.', to_char(new.week_start, 'DD Mon YYYY')
      using errcode = 'check_violation';
  end if;

  new.staff_id := v_placement.staff_id;
  new.client_id := v_placement.client_id;
  return new;
end;
$$;

create trigger timesheets_set_parties
  before insert or update on public.timesheets
  for each row execute function public.timesheet_set_parties();

create trigger timesheets_set_updated_at
  before update on public.timesheets
  for each row execute function public.set_updated_at();

-- Record a 'created' event for every new timesheet.
create or replace function public.timesheet_log_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.timesheet_events (timesheet_id, action, actor_id, snapshot)
  values (new.id, 'created', (select auth.uid()), public.timesheet_snapshot(new.id));
  return null;
end;
$$;

create trigger timesheets_log_created
  after insert on public.timesheets
  for each row execute function public.timesheet_log_created();

-- Entries: date inside the week and the placement, and no changes while submitted or approved.
-- The only exception is invoice_line_id and payroll_line_id, which only the generators can set
-- (employees and managers have no column privilege on them; see 010).
create or replace function public.guard_timesheet_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ts public.timesheets%rowtype;
  v_placement public.placements%rowtype;
  v_timesheet_id uuid;
begin
  v_timesheet_id := case when tg_op = 'DELETE' then old.timesheet_id else new.timesheet_id end;
  select * into v_ts from public.timesheets where id = v_timesheet_id;

  -- Parent already gone: this is a cascade from deleting the timesheet itself.
  if not found then
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  if tg_op = 'UPDATE' then
    if new.timesheet_id <> old.timesheet_id then
      raise exception 'An entry cannot be moved to another timesheet.' using errcode = 'check_violation';
    end if;
    -- Only the billing and payroll links changed: always allowed.
    if new.work_date = old.work_date and new.hours = old.hours and new.notes is not distinct from old.notes then
      return new;
    end if;
  end if;

  if v_ts.status in ('submitted', 'approved') then
    raise exception 'This timesheet is %, so its hours cannot be changed.', v_ts.status
      using errcode = 'check_violation';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  if new.work_date < v_ts.week_start or new.work_date > v_ts.week_start + 6 then
    raise exception '% is not in the week starting %.', to_char(new.work_date, 'DD Mon YYYY'), to_char(v_ts.week_start, 'DD Mon YYYY')
      using errcode = 'check_violation';
  end if;

  select * into v_placement from public.placements where id = v_ts.placement_id;
  if new.work_date < v_placement.start_date
     or (v_placement.end_date is not null and new.work_date > v_placement.end_date) then
    raise exception '% is outside this placement''s dates.', to_char(new.work_date, 'DD Mon YYYY')
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger timesheet_entries_guard
  before insert or update or delete on public.timesheet_entries
  for each row execute function public.guard_timesheet_entry();

create trigger timesheet_entries_set_updated_at
  before update on public.timesheet_entries
  for each row execute function public.set_updated_at();

-- Keep timesheets.total_hours equal to the sum of its entries.
create or replace function public.sync_timesheet_total()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_timesheet_id uuid;
begin
  if tg_op = 'UPDATE' and new.hours = old.hours then
    return null;
  end if;
  v_timesheet_id := case when tg_op = 'DELETE' then old.timesheet_id else new.timesheet_id end;
  update public.timesheets t
     set total_hours = coalesce((select sum(e.hours) from public.timesheet_entries e where e.timesheet_id = t.id), 0)
   where t.id = v_timesheet_id;
  return null;
end;
$$;

create trigger timesheet_entries_sync_total
  after insert or update or delete on public.timesheet_entries
  for each row execute function public.sync_timesheet_total();

-- Shared guard for history tables that must never change.
create or replace function public.prevent_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Rows in % are permanent: % is not allowed.', tg_table_name, lower(tg_op)
    using errcode = 'insufficient_privilege';
end;
$$;

create trigger timesheet_events_no_change
  before update or delete on public.timesheet_events
  for each row execute function public.prevent_change();

alter table public.timesheets enable row level security;
alter table public.timesheet_entries enable row level security;
alter table public.timesheet_events enable row level security;

revoke all on public.timesheets, public.timesheet_entries, public.timesheet_events from public, anon, authenticated;
grant all on public.timesheets, public.timesheet_entries, public.timesheet_events to service_role;
