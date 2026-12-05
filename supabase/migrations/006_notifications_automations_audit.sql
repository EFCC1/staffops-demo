-- 006_notifications_automations_audit: notifications, automations (seeded), automation_runs,
-- weekly_reports, audit_log and the generic audit trigger.

-- 3.17 notifications
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_profile_id uuid references public.profiles(id) on delete cascade,
  recipient_email text,
  channel public.notification_channel not null,
  type public.notification_type not null,
  subject text not null,
  body text not null,
  link_path text,
  related_table text,
  related_id uuid,
  status public.notification_status not null default 'queued',
  attempt_count smallint not null default 0,
  next_attempt_at timestamptz,
  provider_message_id text unique,
  last_error text,
  sent_at timestamptz,
  delivered_at timestamptz,
  read_at timestamptz,
  escalated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notifications_recipient_check check (
    (channel <> 'email' or recipient_email is not null)
    and (channel <> 'in_app' or recipient_profile_id is not null)
  )
);
create index notifications_status_next_attempt_idx on public.notifications (status, next_attempt_at);
create index notifications_recipient_read_idx on public.notifications (recipient_profile_id, read_at);
create index notifications_related_idx on public.notifications (related_table, related_id);

-- 3.18 automations
create table public.automations (
  key text primary key,
  name text not null,
  description text not null,
  trigger public.run_trigger not null,
  schedule_label text,
  n8n_workflow_id text,
  enabled boolean not null default true,
  minutes_saved_per_success numeric(6,2) not null default 0 check (minutes_saved_per_success >= 0),
  updated_at timestamptz not null default now()
);

insert into public.automations (key, name, description, trigger, schedule_label, minutes_saved_per_success) values
  ('timesheet-reminders', 'Timesheet reminders',
   'Reminds staff whose timesheet is missing after the deadline, once per working day. After the set number of reminders, it escalates to managers.',
   'schedule', 'Daily at 09:00, Mon to Fri', 15),
  ('email-retries', 'Email retries',
   'Resends emails that failed, up to the set number of attempts. When the attempts run out, it escalates to managers.',
   'schedule', 'Every 30 minutes', 2),
  ('invoice-overdue', 'Overdue invoices',
   'Marks invoices overdue after the due date and sends reminders 1, 7 and 14 days later. After the last reminder, it escalates to managers.',
   'schedule', 'Daily at 08:00', 10),
  ('generate-invoices', 'Draft invoices',
   'Creates draft invoices from approved hours when a billing period ends: monthly clients on the 1st, weekly clients on Monday. A manager checks and sends each one.',
   'schedule', 'Daily at 06:00', 30),
  ('generate-payroll', 'Draft payroll',
   'Creates draft payroll runs from approved hours and fixed pay when a pay period ends. A manager reviews and approves each run.',
   'schedule', 'Daily at 06:30', 30),
  ('weekly-report', 'Weekly report',
   'Calculates last week''s figures and writes a short summary for the Monday meeting.',
   'schedule', 'Monday at 07:00', 45),
  ('n8n-sync', 'n8n run check',
   'Checks n8n for workflow runs that failed before they reached StaffOps, so every failure shows in Run History.',
   'schedule', 'Every 15 minutes', 0);

-- 3.19 automation_runs
create table public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  automation_key text not null references public.automations(key),
  n8n_execution_id text,
  trigger public.run_trigger not null,
  status public.run_status not null default 'running',
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  duration_ms integer generated always as ((extract(epoch from (finished_at - started_at)) * 1000)::integer) stored,
  items_processed integer not null default 0,
  items_failed integer not null default 0,
  input jsonb,
  output jsonb,
  error_message text,
  retry_of uuid references public.automation_runs(id),
  created_at timestamptz not null default now()
);
create index automation_runs_automation_key_idx on public.automation_runs (automation_key, started_at desc);
create index automation_runs_retry_of_idx on public.automation_runs (retry_of);
create index automation_runs_status_idx on public.automation_runs (status, started_at desc);
create unique index automation_runs_n8n_execution_id_uniq on public.automation_runs (n8n_execution_id)
  where n8n_execution_id is not null;

-- 3.20 weekly_reports
create table public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  week_start date not null check (extract(isodow from week_start) = 1),
  week_end date not null,
  status public.report_status not null default 'generating',
  figures jsonb not null,
  summary text,
  model text,
  generated_by public.run_trigger not null,
  requested_by uuid references public.profiles(id),
  error text,
  created_at timestamptz not null default now(),
  constraint weekly_reports_week_check check (week_end = week_start + 6)
);
create index weekly_reports_week_idx on public.weekly_reports (week_start, created_at desc);
create index weekly_reports_requested_by_idx on public.weekly_reports (requested_by);

-- 3.21 audit_log (never updated or deleted)
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  table_name text not null,
  record_id uuid,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_actor_id_idx on public.audit_log (actor_id);
create index audit_log_record_idx on public.audit_log (table_name, record_id);
create index audit_log_created_at_idx on public.audit_log (created_at desc);

create trigger audit_log_no_change
  before update or delete on public.audit_log
  for each row execute function public.prevent_change();

-- Generic audit trigger: one row per insert, update or delete, with the acting user from auth.uid().
create or replace function public.log_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_after jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_key text;
  v_actor uuid := (select auth.uid());
begin
  if tg_op = 'UPDATE' and v_before = v_after then
    return null;
  end if;

  v_key := coalesce(v_after, v_before) ->> 'id';
  if v_key is null then
    v_key := coalesce(v_after, v_before) ->> 'placement_id';
  end if;

  -- Only record an actor that has a profile (server jobs have none).
  if v_actor is not null and not exists (select 1 from public.profiles p where p.id = v_actor) then
    v_actor := null;
  end if;

  insert into public.audit_log (actor_id, action, table_name, record_id, before, after)
  values (
    v_actor,
    lower(tg_op),
    tg_table_name,
    case when v_key ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then v_key::uuid end,
    v_before,
    v_after
  );
  return null;
end;
$$;

create trigger audit_staff after insert or update or delete on public.staff for each row execute function public.log_audit();
create trigger audit_clients after insert or update or delete on public.clients for each row execute function public.log_audit();
create trigger audit_placements after insert or update or delete on public.placements for each row execute function public.log_audit();
create trigger audit_placement_billing after insert or update or delete on public.placement_billing for each row execute function public.log_audit();
create trigger audit_invoices after insert or update or delete on public.invoices for each row execute function public.log_audit();
create trigger audit_payments after insert or update or delete on public.payments for each row execute function public.log_audit();
create trigger audit_payment_reversals after insert or update or delete on public.payment_reversals for each row execute function public.log_audit();
create trigger audit_payroll_runs after insert or update or delete on public.payroll_runs for each row execute function public.log_audit();
create trigger audit_payroll_lines after insert or update or delete on public.payroll_lines for each row execute function public.log_audit();
create trigger audit_settings after insert or update or delete on public.settings for each row execute function public.log_audit();

create trigger notifications_set_updated_at before update on public.notifications for each row execute function public.set_updated_at();
create trigger automations_set_updated_at before update on public.automations for each row execute function public.set_updated_at();

alter table public.notifications enable row level security;
alter table public.automations enable row level security;
alter table public.automation_runs enable row level security;
alter table public.weekly_reports enable row level security;
alter table public.audit_log enable row level security;

revoke all on public.notifications, public.automations, public.automation_runs, public.weekly_reports, public.audit_log
  from public, anon, authenticated;
grant all on public.notifications, public.automations, public.automation_runs, public.weekly_reports, public.audit_log
  to service_role;
