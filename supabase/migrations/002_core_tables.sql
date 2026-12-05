-- 002_core_tables: settings, profiles, staff, clients, placements, placement_billing.
-- RLS is switched on here and every default privilege is removed. Policies and grants come in 010.

-- Shared trigger function: keeps updated_at current on every table that has it.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 3.1 settings (one row only)
create table public.settings (
  id smallint primary key default 1 check (id = 1),
  company_name text not null default 'Winnors Ltd',
  timezone text not null default 'Europe/London',
  timesheet_deadline_dow smallint not null default 5 check (timesheet_deadline_dow between 1 and 7),
  timesheet_deadline_time time not null default '17:00',
  reminders_before_escalation smallint not null default 3 check (reminders_before_escalation >= 1),
  email_max_retries smallint not null default 3 check (email_max_retries >= 0),
  email_retry_minutes smallint not null default 30 check (email_retry_minutes > 0),
  invoice_reminder_days smallint[] not null default '{1,7,14}',
  default_payment_terms_days smallint not null default 14 check (default_payment_terms_days between 0 and 120),
  vat_rate numeric(5,2) not null default 20.00 check (vat_rate >= 0),
  utilisation_under_pct smallint not null default 80 check (utilisation_under_pct > 0),
  utilisation_over_pct smallint not null default 110 check (utilisation_over_pct > 0),
  biweekly_anchor_date date not null default '2026-01-05' check (extract(isodow from biweekly_anchor_date) = 1),
  invoice_payment_instructions text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1);

-- 3.2 profiles (one row per login)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'employee',
  full_name text not null default '',
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.3 staff
create table public.staff (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null unique check (email = lower(email)),
  phone text,
  job_title text not null,
  employment_status public.employment_status not null default 'onboarding',
  start_date date not null,
  end_date date,
  expected_weekly_hours numeric(5,2) not null default 40 check (expected_weekly_hours > 0),
  working_days smallint[] not null default '{1,2,3,4,5}',
  pay_type public.pay_type not null default 'hourly',
  pay_frequency public.pay_frequency not null default 'monthly',
  hourly_pay_rate numeric(10,2),
  fixed_pay_amount numeric(12,2),
  user_id uuid unique references auth.users(id) on delete set null,
  invite_status public.invite_status not null default 'not_invited',
  invited_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_pay_check check (
    (pay_type = 'hourly' and hourly_pay_rate > 0 and fixed_pay_amount is null)
    or (pay_type = 'fixed' and fixed_pay_amount > 0 and hourly_pay_rate is null)
  ),
  constraint staff_dates_check check (end_date is null or end_date >= start_date),
  constraint staff_working_days_check check (working_days <@ '{1,2,3,4,5,6,7}'::smallint[])
);
create index staff_created_by_idx on public.staff (created_by);

-- 3.4 clients
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  contact_name text not null,
  contact_email text not null,
  billing_email text not null,
  phone text,
  address_line1 text not null,
  address_line2 text,
  city text not null,
  postcode text not null,
  country text not null default 'United Kingdom',
  status public.client_status not null default 'active',
  paused_from date,
  billing_frequency public.billing_frequency not null default 'monthly',
  payment_terms_days smallint not null default 14 check (payment_terms_days between 0 and 120),
  stripe_customer_id text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint clients_paused_check check (status <> 'paused' or paused_from is not null)
);

-- 3.5 placements (employee-to-client link)
create table public.placements (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff(id) on delete restrict,
  client_id uuid not null references public.clients(id) on delete restrict,
  role_title text not null,
  status public.placement_status not null default 'active',
  start_date date not null,
  end_date date,
  expected_weekly_hours numeric(5,2) not null check (expected_weekly_hours > 0),
  ended_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint placements_dates_check check (end_date is null or end_date >= start_date),
  constraint placements_ended_check check (status <> 'ended' or end_date is not null)
);
create index placements_staff_id_idx on public.placements (staff_id);
create index placements_client_id_idx on public.placements (client_id);

-- 3.6 placement_billing (managers only)
create table public.placement_billing (
  placement_id uuid primary key references public.placements(id) on delete cascade,
  billing_type public.billing_type not null default 'hourly',
  hourly_bill_rate numeric(10,2),
  fixed_bill_amount numeric(12,2),
  updated_at timestamptz not null default now(),
  constraint placement_billing_check check (
    (billing_type = 'hourly' and hourly_bill_rate > 0 and fixed_bill_amount is null)
    or (billing_type = 'fixed' and fixed_bill_amount > 0 and hourly_bill_rate is null)
  )
);

-- Every placement must have exactly one billing row by the end of the transaction that creates it.
create or replace function public.check_placement_has_billing()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.placement_billing b where b.placement_id = new.id)
     and exists (select 1 from public.placements p where p.id = new.id) then
    raise exception 'Placement % has no billing row. Create placements with create_placement().', new.id
      using errcode = 'check_violation';
  end if;
  return null;
end;
$$;

create constraint trigger placements_require_billing
  after insert on public.placements
  deferrable initially deferred
  for each row execute function public.check_placement_has_billing();

-- updated_at triggers
create trigger settings_set_updated_at before update on public.settings for each row execute function public.set_updated_at();
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger staff_set_updated_at before update on public.staff for each row execute function public.set_updated_at();
create trigger clients_set_updated_at before update on public.clients for each row execute function public.set_updated_at();
create trigger placements_set_updated_at before update on public.placements for each row execute function public.set_updated_at();
create trigger placement_billing_set_updated_at before update on public.placement_billing for each row execute function public.set_updated_at();

-- RLS on, every default privilege removed, full access for the server's secret key.
alter table public.settings enable row level security;
alter table public.profiles enable row level security;
alter table public.staff enable row level security;
alter table public.clients enable row level security;
alter table public.placements enable row level security;
alter table public.placement_billing enable row level security;

revoke all on public.settings, public.profiles, public.staff, public.clients, public.placements, public.placement_billing
  from public, anon, authenticated;
grant all on public.settings, public.profiles, public.staff, public.clients, public.placements, public.placement_billing
  to service_role;
