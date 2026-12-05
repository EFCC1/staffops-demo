-- 004_billing_tables: invoices, invoice_lines, payments, payment_reversals, stripe_events,
-- the invoice number sequence and the triggers that work out amount_paid and status from payments.

-- Today's date in the company time zone (Europe/London by default).
create or replace function public.company_today()
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select (now() at time zone coalesce((select s.timezone from public.settings s where s.id = 1), 'Europe/London'))::date;
$$;

-- Invoice numbers: INV-2026-0001, INV-2026-0002, ...
create sequence public.invoice_number_seq start 1;

create or replace function public.next_invoice_number()
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select 'INV-' || to_char(public.company_today(), 'YYYY') || '-'
         || lpad(nextval('public.invoice_number_seq')::text, 4, '0');
$$;

-- 3.10 invoices
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique default public.next_invoice_number(),
  client_id uuid not null references public.clients(id) on delete restrict,
  period_start date not null,
  period_end date not null,
  issue_date date,
  due_date date,
  status public.invoice_status not null default 'draft',
  subtotal numeric(12,2) not null default 0,
  vat_rate numeric(5,2) not null check (vat_rate >= 0),
  vat_amount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  amount_paid numeric(12,2) not null default 0,
  balance_due numeric(12,2) generated always as (total - amount_paid) stored,
  pdf_path text,
  pay_token uuid not null unique default gen_random_uuid(),
  sent_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invoices_period_check check (period_end >= period_start),
  constraint invoices_amount_paid_check check (amount_paid >= 0 and amount_paid <= total),
  constraint invoices_cancel_check check (status <> 'cancelled' or (cancelled_at is not null and cancel_reason is not null))
);
create index invoices_client_id_idx on public.invoices (client_id);
create index invoices_created_by_idx on public.invoices (created_by);
create index invoices_status_due_idx on public.invoices (status, due_date);
-- The same client period can never be billed twice (cancelled invoices do not count).
create unique index invoices_client_period_uniq on public.invoices (client_id, period_start, period_end)
  where status <> 'cancelled';

-- 3.11 invoice_lines
create table public.invoice_lines (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  placement_id uuid references public.placements(id),
  staff_id uuid references public.staff(id),
  line_type public.invoice_line_type not null,
  description text not null,
  hours numeric(7,2),
  rate numeric(10,2),
  amount numeric(12,2) not null,
  period_start date not null,
  period_end date not null,
  created_at timestamptz not null default now(),
  constraint invoice_lines_period_check check (period_end >= period_start)
);
create index invoice_lines_invoice_id_idx on public.invoice_lines (invoice_id);
create index invoice_lines_placement_id_idx on public.invoice_lines (placement_id);
create index invoice_lines_staff_id_idx on public.invoice_lines (staff_id);

-- 3.12 payments (never edited or deleted)
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  paid_on date not null,
  method public.payment_method not null,
  reference text,
  source public.payment_source not null,
  stripe_payment_intent_id text unique,
  stripe_checkout_session_id text unique,
  recorded_by uuid references public.profiles(id),
  notes text,
  created_at timestamptz not null default now(),
  constraint payments_source_check check (
    (source <> 'stripe_verified' or stripe_payment_intent_id is not null)
    and (source <> 'manual' or recorded_by is not null)
  )
);
create index payments_invoice_id_idx on public.payments (invoice_id);
create index payments_recorded_by_idx on public.payments (recorded_by);

-- 3.13 payment_reversals (never edited or deleted)
create table public.payment_reversals (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null unique references public.payments(id),
  amount numeric(12,2) not null check (amount > 0),
  reason text not null check (length(trim(reason)) > 0),
  reversed_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create index payment_reversals_reversed_by_idx on public.payment_reversals (reversed_by);

-- 3.14 stripe_events (webhook idempotency; server only)
create table public.stripe_events (
  id text primary key,
  type text not null,
  payload jsonb not null,
  processed_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);

-- Work out amount_paid and status from the payments. Draft and cancelled invoices are never changed.
-- Also used by the invoice-overdue job to move invoices to overdue when the due date passes.
create or replace function public.refresh_invoice(p_invoice_id uuid)
returns public.invoice_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.invoices%rowtype;
  v_paid numeric(12,2);
  v_status public.invoice_status;
begin
  select * into v_inv from public.invoices where id = p_invoice_id for update;
  if not found then
    raise exception 'Invoice % does not exist.', p_invoice_id using errcode = 'no_data_found';
  end if;
  if v_inv.status in ('draft', 'cancelled') then
    return v_inv.status;
  end if;

  select coalesce(sum(p.amount), 0)
         - coalesce(sum(r.amount), 0)
    into v_paid
    from public.payments p
    left join public.payment_reversals r on r.payment_id = p.id
   where p.invoice_id = p_invoice_id;

  if v_inv.total - v_paid <= 0 then
    v_status := 'paid';
  elsif v_inv.due_date is not null and v_inv.due_date < public.company_today() then
    v_status := 'overdue';
  elsif v_paid > 0 then
    v_status := 'partially_paid';
  else
    v_status := 'sent';
  end if;

  update public.invoices
     set amount_paid = v_paid, status = v_status
   where id = p_invoice_id
     and (amount_paid is distinct from v_paid or status is distinct from v_status);

  return v_status;
end;
$$;

-- Before a payment: the invoice must be issued, not cancelled, and the payment must not overpay it.
create or replace function public.check_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.invoices%rowtype;
begin
  select * into v_inv from public.invoices where id = new.invoice_id for update;
  if v_inv.status in ('draft', 'cancelled') then
    raise exception 'Invoice % is %, so it cannot take payments.', v_inv.invoice_number, v_inv.status
      using errcode = 'check_violation';
  end if;
  if v_inv.amount_paid + new.amount > v_inv.total then
    raise exception 'A payment of £% would take invoice % above its total of £% (£% already paid).',
      new.amount, v_inv.invoice_number, v_inv.total, v_inv.amount_paid
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger payments_check
  before insert on public.payments
  for each row execute function public.check_payment();

-- Before a reversal: it must reverse the full payment amount.
create or replace function public.check_payment_reversal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_amount numeric(12,2);
begin
  select amount into v_amount from public.payments where id = new.payment_id;
  if new.amount <> v_amount then
    raise exception 'A reversal must match the payment amount of £%.', v_amount using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger payment_reversals_check
  before insert on public.payment_reversals
  for each row execute function public.check_payment_reversal();

-- After a payment or a reversal: recalculate the invoice.
create or replace function public.recalculate_invoice()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invoice_id uuid;
begin
  if tg_table_name = 'payments' then
    v_invoice_id := new.invoice_id;
  else
    select p.invoice_id into v_invoice_id from public.payments p where p.id = new.payment_id;
  end if;
  perform public.refresh_invoice(v_invoice_id);
  return null;
end;
$$;

create trigger payments_recalculate_invoice
  after insert on public.payments
  for each row execute function public.recalculate_invoice();

create trigger payment_reversals_recalculate_invoice
  after insert on public.payment_reversals
  for each row execute function public.recalculate_invoice();

create trigger payments_no_change
  before update or delete on public.payments
  for each row execute function public.prevent_change();

create trigger payment_reversals_no_change
  before update or delete on public.payment_reversals
  for each row execute function public.prevent_change();

create trigger invoices_set_updated_at
  before update on public.invoices
  for each row execute function public.set_updated_at();

alter table public.invoices enable row level security;
alter table public.invoice_lines enable row level security;
alter table public.payments enable row level security;
alter table public.payment_reversals enable row level security;
alter table public.stripe_events enable row level security;

revoke all on public.invoices, public.invoice_lines, public.payments, public.payment_reversals, public.stripe_events
  from public, anon, authenticated;
grant all on public.invoices, public.invoice_lines, public.payments, public.payment_reversals, public.stripe_events
  to service_role;
revoke all on sequence public.invoice_number_seq from public, anon, authenticated;
grant usage, select on sequence public.invoice_number_seq to service_role;
