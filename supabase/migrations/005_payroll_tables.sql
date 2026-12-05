-- 005_payroll_tables: payroll_runs, payroll_lines, their triggers, and the foreign keys from
-- timesheet_entries to invoice_lines and payroll_lines (now that both tables exist).

-- 3.15 payroll_runs
create table public.payroll_runs (
  id uuid primary key default gen_random_uuid(),
  pay_frequency public.pay_frequency not null,
  period_start date not null,
  period_end date not null,
  status public.payroll_status not null default 'draft',
  total_amount numeric(12,2) not null default 0,
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  paid_on date,
  paid_reference text,
  marked_paid_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (pay_frequency, period_start, period_end),
  constraint payroll_runs_period_check check (period_end >= period_start),
  constraint payroll_runs_paid_check check (status <> 'paid' or (paid_on is not null and paid_reference is not null))
);
create index payroll_runs_approved_by_idx on public.payroll_runs (approved_by);
create index payroll_runs_marked_paid_by_idx on public.payroll_runs (marked_paid_by);

-- 3.16 payroll_lines
create table public.payroll_lines (
  id uuid primary key default gen_random_uuid(),
  payroll_run_id uuid not null references public.payroll_runs(id) on delete cascade,
  staff_id uuid not null references public.staff(id),
  pay_type public.pay_type not null,
  hourly_rate numeric(10,2),
  fixed_amount numeric(12,2),
  approved_hours numeric(7,2) not null default 0,
  gross_amount numeric(12,2) not null,
  adjustment_amount numeric(12,2) not null default 0,
  adjustment_note text,
  total_amount numeric(12,2) generated always as (gross_amount + adjustment_amount) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (payroll_run_id, staff_id),
  constraint payroll_lines_adjustment_note_check check (
    adjustment_amount = 0 or (adjustment_note is not null and length(trim(adjustment_note)) > 0)
  )
);
create index payroll_lines_staff_id_idx on public.payroll_lines (staff_id);

-- Lines cannot change once the run is approved or paid.
create or replace function public.guard_payroll_line()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.payroll_status;
begin
  select status into v_status
    from public.payroll_runs
   where id = case when tg_op = 'DELETE' then old.payroll_run_id else new.payroll_run_id end;

  -- Run already gone: cascade from deleting the run.
  if not found then
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  if v_status in ('approved', 'paid') then
    raise exception 'This payroll run is %, so its lines cannot be changed.', v_status using errcode = 'check_violation';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger payroll_lines_guard
  before insert or update or delete on public.payroll_lines
  for each row execute function public.guard_payroll_line();

-- Keep payroll_runs.total_amount equal to the sum of its lines.
create or replace function public.sync_payroll_run_total()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_run_id uuid;
begin
  v_run_id := case when tg_op = 'DELETE' then old.payroll_run_id else new.payroll_run_id end;
  update public.payroll_runs r
     set total_amount = coalesce((select sum(l.total_amount) from public.payroll_lines l where l.payroll_run_id = r.id), 0)
   where r.id = v_run_id;
  return null;
end;
$$;

create trigger payroll_lines_sync_total
  after insert or update or delete on public.payroll_lines
  for each row execute function public.sync_payroll_run_total();

create trigger payroll_runs_set_updated_at before update on public.payroll_runs for each row execute function public.set_updated_at();
create trigger payroll_lines_set_updated_at before update on public.payroll_lines for each row execute function public.set_updated_at();

-- Links from each day's hours to the invoice line and payroll line that billed and paid them.
alter table public.timesheet_entries
  add constraint timesheet_entries_invoice_line_id_fkey
    foreign key (invoice_line_id) references public.invoice_lines(id) on delete set null,
  add constraint timesheet_entries_payroll_line_id_fkey
    foreign key (payroll_line_id) references public.payroll_lines(id) on delete set null;

alter table public.payroll_runs enable row level security;
alter table public.payroll_lines enable row level security;

revoke all on public.payroll_runs, public.payroll_lines from public, anon, authenticated;
grant all on public.payroll_runs, public.payroll_lines to service_role;
