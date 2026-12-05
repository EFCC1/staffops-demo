-- 008_rls_policies_and_grants: section 4. One policy per table and action (manager and employee
-- conditions combined), then the privileges for the authenticated role. Nothing is granted to anon.
-- Where the spec gives a role only part of a table (own name, read_at, enabled), the grant is
-- limited to those columns, so the rule is enforced by the database, not just the app.

-- settings: everyone signed in reads; managers update.
create policy settings_select on public.settings for select to authenticated using (true);
create policy settings_update on public.settings for update to authenticated
  using ((select public.is_manager())) with check ((select public.is_manager()));
grant select, update on public.settings to authenticated;

-- profiles: managers read and update all; employees read and update their own (full_name only:
-- role changes by non-managers are blocked by guard_profile_update, email cannot be changed).
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()))
  with check (id = (select auth.uid()) or (select public.is_manager()));
grant select on public.profiles to authenticated;
grant update (full_name, role) on public.profiles to authenticated;

-- staff: managers all; employees read their own row.
create policy staff_select on public.staff for select to authenticated
  using ((select public.is_manager()) or user_id = (select auth.uid()));
create policy staff_insert on public.staff for insert to authenticated
  with check ((select public.is_manager()));
create policy staff_update on public.staff for update to authenticated
  using ((select public.is_manager())) with check ((select public.is_manager()));
grant select, insert, update on public.staff to authenticated;

-- clients: managers only (employees use get_my_placements()).
create policy clients_select on public.clients for select to authenticated using ((select public.is_manager()));
create policy clients_insert on public.clients for insert to authenticated with check ((select public.is_manager()));
create policy clients_update on public.clients for update to authenticated
  using ((select public.is_manager())) with check ((select public.is_manager()));
grant select, insert, update on public.clients to authenticated;

-- placements: managers all; employees read their own.
create policy placements_select on public.placements for select to authenticated
  using ((select public.is_manager()) or staff_id = (select public.my_staff_id()));
create policy placements_insert on public.placements for insert to authenticated with check ((select public.is_manager()));
create policy placements_update on public.placements for update to authenticated
  using ((select public.is_manager())) with check ((select public.is_manager()));
grant select, insert, update on public.placements to authenticated;

-- placement_billing: managers only.
create policy placement_billing_select on public.placement_billing for select to authenticated using ((select public.is_manager()));
create policy placement_billing_insert on public.placement_billing for insert to authenticated with check ((select public.is_manager()));
create policy placement_billing_update on public.placement_billing for update to authenticated
  using ((select public.is_manager())) with check ((select public.is_manager()));
grant select, insert, update on public.placement_billing to authenticated;

-- timesheets: managers all; employees read own, create own drafts, edit own note while draft or
-- rejected. Status, approval and rejection columns are not granted: they change only through
-- submit_timesheet, approve_timesheet, reject_timesheet and reopen_timesheet.
create policy timesheets_select on public.timesheets for select to authenticated
  using ((select public.is_manager()) or staff_id = (select public.my_staff_id()));
create policy timesheets_insert on public.timesheets for insert to authenticated
  with check ((select public.is_manager()) or (staff_id = (select public.my_staff_id()) and status = 'draft'));
create policy timesheets_update on public.timesheets for update to authenticated
  using ((select public.is_manager()) or (staff_id = (select public.my_staff_id()) and status in ('draft', 'rejected')))
  with check ((select public.is_manager()) or (staff_id = (select public.my_staff_id()) and status in ('draft', 'rejected')));
grant select on public.timesheets to authenticated;
grant insert (placement_id, week_start, employee_note) on public.timesheets to authenticated;
grant update (employee_note) on public.timesheets to authenticated;

-- timesheet_entries: managers all; employees read own, and write own only while the parent
-- timesheet is draft or rejected. invoice_line_id and payroll_line_id are not granted.
create policy timesheet_entries_select on public.timesheet_entries for select to authenticated
  using (
    (select public.is_manager())
    or exists (select 1 from public.timesheets t
                where t.id = timesheet_id and t.staff_id = (select public.my_staff_id()))
  );
create policy timesheet_entries_insert on public.timesheet_entries for insert to authenticated
  with check (
    (select public.is_manager())
    or exists (select 1 from public.timesheets t
                where t.id = timesheet_id and t.staff_id = (select public.my_staff_id())
                  and t.status in ('draft', 'rejected'))
  );
create policy timesheet_entries_update on public.timesheet_entries for update to authenticated
  using (
    (select public.is_manager())
    or exists (select 1 from public.timesheets t
                where t.id = timesheet_id and t.staff_id = (select public.my_staff_id())
                  and t.status in ('draft', 'rejected'))
  )
  with check (
    (select public.is_manager())
    or exists (select 1 from public.timesheets t
                where t.id = timesheet_id and t.staff_id = (select public.my_staff_id())
                  and t.status in ('draft', 'rejected'))
  );
create policy timesheet_entries_delete on public.timesheet_entries for delete to authenticated
  using (
    (select public.is_manager())
    or exists (select 1 from public.timesheets t
                where t.id = timesheet_id and t.staff_id = (select public.my_staff_id())
                  and t.status in ('draft', 'rejected'))
  );
grant select, delete on public.timesheet_entries to authenticated;
grant insert (timesheet_id, work_date, hours, notes) on public.timesheet_entries to authenticated;
grant update (work_date, hours, notes) on public.timesheet_entries to authenticated;

-- timesheet_events: managers read all; employees read their own timesheets' history.
create policy timesheet_events_select on public.timesheet_events for select to authenticated
  using (
    (select public.is_manager())
    or exists (select 1 from public.timesheets t
                where t.id = timesheet_id and t.staff_id = (select public.my_staff_id()))
  );
grant select on public.timesheet_events to authenticated;

-- Money tables: managers read; every write goes through a security definer function.
create policy invoices_select on public.invoices for select to authenticated using ((select public.is_manager()));
create policy invoice_lines_select on public.invoice_lines for select to authenticated using ((select public.is_manager()));
create policy payments_select on public.payments for select to authenticated using ((select public.is_manager()));
create policy payment_reversals_select on public.payment_reversals for select to authenticated using ((select public.is_manager()));
create policy payroll_runs_select on public.payroll_runs for select to authenticated using ((select public.is_manager()));
create policy payroll_lines_select on public.payroll_lines for select to authenticated using ((select public.is_manager()));
grant select on public.invoices, public.invoice_lines, public.payments, public.payment_reversals,
                public.payroll_runs, public.payroll_lines to authenticated;

-- stripe_events: server only. RLS on, no policies, no grants.

-- notifications: managers read all; everyone reads and marks read their own.
create policy notifications_select on public.notifications for select to authenticated
  using ((select public.is_manager()) or recipient_profile_id = (select auth.uid()));
create policy notifications_update on public.notifications for update to authenticated
  using (recipient_profile_id = (select auth.uid()))
  with check (recipient_profile_id = (select auth.uid()));
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Marking an in-app message read also sets its status to 'read'.
create or replace function public.notification_mark_read()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.channel = 'in_app' and new.read_at is not null and old.read_at is null then
    new.status := 'read';
  end if;
  return new;
end;
$$;

create trigger notifications_mark_read
  before update of read_at on public.notifications
  for each row execute function public.notification_mark_read();

-- automations: managers read, and switch on or off.
create policy automations_select on public.automations for select to authenticated using ((select public.is_manager()));
create policy automations_update on public.automations for update to authenticated
  using ((select public.is_manager())) with check ((select public.is_manager()));
grant select on public.automations to authenticated;
grant update (enabled) on public.automations to authenticated;

-- automation_runs, weekly_reports, audit_log: managers read.
create policy automation_runs_select on public.automation_runs for select to authenticated using ((select public.is_manager()));
create policy weekly_reports_select on public.weekly_reports for select to authenticated using ((select public.is_manager()));
create policy audit_log_select on public.audit_log for select to authenticated using ((select public.is_manager()));
grant select on public.automation_runs, public.weekly_reports, public.audit_log to authenticated;
