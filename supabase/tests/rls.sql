-- supabase/tests/rls.sql
-- Row Level Security and workflow tests for the StaffOps database.
--
-- How it works: everything runs inside one transaction. The script creates test users, staff,
-- a client, placements and timesheets, then acts as each user in turn (by switching to the
-- 'authenticated' or 'anon' role and setting the login claims, exactly as Supabase does for a real
-- request). Each check writes a row to a temporary results table.
--
-- The last statement raises an error that carries the results as JSON. Raising the error rolls
-- back the whole transaction, so the test leaves nothing behind in the database.
-- Run it with the Supabase MCP execute_sql tool, or paste it into the Supabase SQL editor.
--
-- One exception: Postgres sequences never roll back, so the test uses up one invoice number.
-- On a database with no real invoices yet, reset the counter afterwards:
--   select setval('public.invoice_number_seq', 1, false);
-- (Phase 1 result, 05 Dec 2026: 34 of 34 checks passed.)

begin;

create temp table rls_results (
  n serial primary key,
  test text not null,
  expected text not null,
  actual text not null,
  passed boolean not null
);
grant all on rls_results to authenticated, anon;
grant usage on sequence rls_results_n_seq to authenticated, anon;

-- ---------------------------------------------------------------------------------------------
-- Setup (as the database owner, which acts like trusted server code)
-- ---------------------------------------------------------------------------------------------

insert into public.staff (id, full_name, email, job_title, employment_status, start_date, pay_type, pay_frequency, hourly_pay_rate)
values
  ('10000000-0000-4000-a000-00000000000a', 'Test Employee A', 'rls.employee.a@test.invalid', 'Bookkeeper', 'active', '2026-11-02', 'hourly', 'monthly', 10.00),
  ('10000000-0000-4000-a000-00000000000b', 'Test Employee B', 'rls.employee.b@test.invalid', 'Developer', 'active', '2026-11-02', 'hourly', 'monthly', 25.00);

-- Logins. handle_new_user() creates the profiles and links the staff records by email.
insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
values
  ('00000000-0000-4000-a000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'rls.manager@test.invalid', '{"role":"manager","full_name":"Test Manager"}', '{}', now(), now(), now()),
  ('00000000-0000-4000-a000-0000000000a2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'rls.employee.a@test.invalid', '{"full_name":"Test Employee A"}', '{}', now(), now(), now()),
  ('00000000-0000-4000-a000-0000000000a3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'rls.employee.b@test.invalid', '{"full_name":"Test Employee B"}', '{}', now(), now(), now());

insert into public.clients (id, business_name, contact_name, contact_email, billing_email, address_line1, city, postcode)
values ('20000000-0000-4000-a000-000000000001', 'RLS Test Client Ltd', 'Casey Contact', 'casey@test.invalid',
        'accounts@test.invalid', '1 Test Street', 'Leeds', 'LS1 1AA');

select public.create_placement('10000000-0000-4000-a000-00000000000a', '20000000-0000-4000-a000-000000000001',
                               'Bookkeeper', '2026-11-02', 40, 'hourly', 20.00, null, null);
select public.create_placement('10000000-0000-4000-a000-00000000000b', '20000000-0000-4000-a000-000000000001',
                               'Developer', '2026-11-02', 40, 'hourly', 45.00, null, null);

insert into public.timesheets (id, placement_id, week_start)
values
  ('30000000-0000-4000-a000-00000000000a',
   (select id from public.placements where staff_id = '10000000-0000-4000-a000-00000000000a'), '2026-11-23'),
  ('30000000-0000-4000-a000-00000000000b',
   (select id from public.placements where staff_id = '10000000-0000-4000-a000-00000000000b'), '2026-11-23');

select public.save_timesheet('30000000-0000-4000-a000-00000000000a',
  '[{"work_date":"2026-11-23","hours":8},{"work_date":"2026-11-24","hours":7,"notes":"Month-end close"}]', 'Test note');
select public.submit_timesheet('30000000-0000-4000-a000-00000000000a');
select public.save_timesheet('30000000-0000-4000-a000-00000000000b', '[{"work_date":"2026-11-23","hours":6}]', null);

do $$
declare
  v_user uuid;
  v_status text;
  v_total numeric;
  v_count int;
begin
  select user_id, invite_status into v_user, v_status from public.staff where id = '10000000-0000-4000-a000-00000000000a';
  insert into rls_results (test, expected, actual, passed)
  values ('Setup: a new login is linked to the staff record with the same email',
          'linked, accepted', coalesce(v_user::text, 'not linked') || ', ' || v_status,
          v_user = '00000000-0000-4000-a000-0000000000a2' and v_status = 'accepted');

  select total_hours into v_total from public.timesheets where id = '30000000-0000-4000-a000-00000000000a';
  insert into rls_results (test, expected, actual, passed)
  values ('Setup: total_hours is kept in sync with the entries', '15.00', v_total::text, v_total = 15);

  select count(*) into v_count from public.notifications where type = 'timesheet_submitted';
  insert into rls_results (test, expected, actual, passed)
  values ('Setup: submitting queues an email and an in-app message to the manager', '2 rows', v_count || ' rows', v_count = 2);

  select count(*) into v_count from public.timesheet_events where timesheet_id = '30000000-0000-4000-a000-00000000000a';
  insert into rls_results (test, expected, actual, passed)
  values ('Setup: history has created, saved and submitted events', '3 events', v_count || ' events', v_count = 3);
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- As employee A
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-0000000000a2","role":"authenticated"}', true);

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.timesheets where staff_id = '10000000-0000-4000-a000-00000000000b';
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot read another employee''s timesheets', '0 rows', v_count || ' rows', v_count = 0);

  select count(*) into v_count from public.timesheet_entries where timesheet_id = '30000000-0000-4000-a000-00000000000b';
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot read another employee''s timesheet entries', '0 rows', v_count || ' rows', v_count = 0);

  select count(*) into v_count from public.timesheets;
  insert into rls_results (test, expected, actual, passed)
  values ('Employee can read their own timesheets', '1 row', v_count || ' rows', v_count = 1);

  select count(*) into v_count from public.placement_billing;
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot read placement_billing (client rates)', '0 rows', v_count || ' rows', v_count = 0);

  select count(*) into v_count from public.clients;
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot read clients', '0 rows', v_count || ' rows', v_count = 0);

  select count(*) into v_count from public.staff;
  insert into rls_results (test, expected, actual, passed)
  values ('Employee can read only their own staff row', '1 row', v_count || ' rows', v_count = 1);

  select count(*) into v_count from public.placements;
  insert into rls_results (test, expected, actual, passed)
  values ('Employee can read only their own placements', '1 row', v_count || ' rows', v_count = 1);

  select count(*) into v_count from public.get_my_placements();
  insert into rls_results (test, expected, actual, passed)
  values ('get_my_placements() returns the employee''s placement', '1 row', v_count || ' rows', v_count = 1);

  select count(*) into v_count from public.invoices;
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot read invoices', '0 rows', v_count || ' rows', v_count = 0);

  select count(*) into v_count from public.audit_log;
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot read the audit log', '0 rows', v_count || ' rows', v_count = 0);

  select count(*) into v_count from public.profiles;
  insert into rls_results (test, expected, actual, passed)
  values ('Employee can read only their own profile', '1 row', v_count || ' rows', v_count = 1);
end;
$$;

do $$
begin
  perform public.approve_timesheet('30000000-0000-4000-a000-00000000000a');
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot approve their own timesheet', 'error', 'approved', false);
exception when others then
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot approve their own timesheet', 'error', sqlerrm, true);
end;
$$;

do $$
begin
  update public.timesheets set status = 'approved' where id = '30000000-0000-4000-a000-00000000000a';
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot set a timesheet''s status directly', 'error', 'updated', false);
exception when others then
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot set a timesheet''s status directly', 'error', sqlerrm, true);
end;
$$;

do $$
begin
  perform public.save_timesheet('30000000-0000-4000-a000-00000000000a', '[{"work_date":"2026-11-23","hours":12}]', null);
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot change hours after submitting', 'error', 'saved', false);
exception when others then
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot change hours after submitting', 'error', sqlerrm, true);
end;
$$;

do $$
begin
  insert into public.timesheet_entries (timesheet_id, work_date, hours)
  values ('30000000-0000-4000-a000-00000000000b', '2026-11-25', 9);
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot add hours to another employee''s timesheet', 'error', 'inserted', false);
exception when others then
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot add hours to another employee''s timesheet', 'error', sqlerrm, true);
end;
$$;

do $$
begin
  perform public.save_timesheet('30000000-0000-4000-a000-00000000000b', '[{"work_date":"2026-11-23","hours":1}]', null);
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot save another employee''s timesheet', 'error', 'saved', false);
exception when others then
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot save another employee''s timesheet', 'error', sqlerrm, true);
end;
$$;

do $$
begin
  update public.profiles set role = 'manager' where id = '00000000-0000-4000-a000-0000000000a2';
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot make themselves a manager', 'error', 'updated', false);
exception when others then
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot make themselves a manager', 'error', sqlerrm, true);
end;
$$;

do $$
begin
  perform public.generate_invoice('20000000-0000-4000-a000-000000000001', '2026-11-01', '2026-11-30');
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot generate an invoice', 'error', 'generated', false);
exception when others then
  insert into rls_results (test, expected, actual, passed)
  values ('Employee cannot generate an invoice', 'error', sqlerrm, true);
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- As a visitor who is not signed in (anon)
-- ---------------------------------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.timesheets;
  insert into rls_results (test, expected, actual, passed)
  values ('Visitor who is not signed in cannot read timesheets', 'error', v_count || ' rows', false);
exception when others then
  insert into rls_results (test, expected, actual, passed)
  values ('Visitor who is not signed in cannot read timesheets', 'error', sqlerrm, true);
end;
$$;

do $$
begin
  perform public.approve_timesheet('30000000-0000-4000-a000-00000000000a');
  insert into rls_results (test, expected, actual, passed)
  values ('Visitor who is not signed in cannot call approve_timesheet', 'error', 'approved', false);
exception when others then
  insert into rls_results (test, expected, actual, passed)
  values ('Visitor who is not signed in cannot call approve_timesheet', 'error', sqlerrm, true);
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- As the manager
-- ---------------------------------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-0000000000a1","role":"authenticated"}', true);

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.timesheets;
  insert into rls_results (test, expected, actual, passed)
  values ('Manager can read every timesheet', '2 rows', v_count || ' rows', v_count = 2);

  select count(*) into v_count from public.placement_billing;
  insert into rls_results (test, expected, actual, passed)
  values ('Manager can read placement_billing', '2 rows', v_count || ' rows', v_count = 2);
end;
$$;

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.stripe_events;
  insert into rls_results (test, expected, actual, passed)
  values ('Manager cannot read stripe_events (server only)', 'error', v_count || ' rows', false);
exception when others then
  insert into rls_results (test, expected, actual, passed)
  values ('Manager cannot read stripe_events (server only)', 'error', sqlerrm, true);
end;
$$;

do $$
begin
  perform public.reject_timesheet('30000000-0000-4000-a000-00000000000a', '   ');
  insert into rls_results (test, expected, actual, passed)
  values ('Rejecting without a reason is refused', 'error', 'rejected', false);
exception when others then
  insert into rls_results (test, expected, actual, passed)
  values ('Rejecting without a reason is refused', 'error', sqlerrm, true);
end;
$$;

do $$
declare
  v_status text;
  v_invoice uuid;
  v_inv record;
  v_lines int;
  v_billed int;
  v_run uuid;
  v_pay numeric;
begin
  perform public.approve_timesheet('30000000-0000-4000-a000-00000000000a');
  select status into v_status from public.timesheets where id = '30000000-0000-4000-a000-00000000000a';
  insert into rls_results (test, expected, actual, passed)
  values ('Manager can approve a submitted timesheet', 'approved', v_status, v_status = 'approved');

  v_invoice := public.generate_invoice('20000000-0000-4000-a000-000000000001', '2026-11-01', '2026-11-30');
  select * into v_inv from public.invoices where id = v_invoice;
  select count(*) into v_lines from public.invoice_lines where invoice_id = v_invoice;
  insert into rls_results (test, expected, actual, passed)
  values ('Invoice: 15 h x £20 = £300.00, VAT £60.00, total £360.00, one line (draft hours not billed)',
          '300.00 / 60.00 / 360.00 / 1 line',
          v_inv.subtotal || ' / ' || v_inv.vat_amount || ' / ' || v_inv.total || ' / ' || v_lines || ' line',
          v_inv.subtotal = 300 and v_inv.vat_amount = 60 and v_inv.total = 360 and v_lines = 1);

  select count(*) into v_billed from public.timesheet_entries where invoice_line_id is not null;
  insert into rls_results (test, expected, actual, passed)
  values ('Invoice: every billed entry is linked to its invoice line', '2 entries', v_billed || ' entries', v_billed = 2);

  v_run := public.generate_payroll_run('monthly', '2026-11-01', '2026-11-30');
  select total_amount into v_pay from public.payroll_runs where id = v_run;
  insert into rls_results (test, expected, actual, passed)
  values ('Payroll: 15 h x £10 = £150.00', '150.00', coalesce(v_pay::text, 'no run'), v_pay = 150);
end;
$$;

do $$
begin
  perform public.generate_invoice('20000000-0000-4000-a000-000000000001', '2026-11-01', '2026-11-30');
  insert into rls_results (test, expected, actual, passed)
  values ('The same client period cannot be invoiced twice', 'error', 'generated', false);
exception when others then
  insert into rls_results (test, expected, actual, passed)
  values ('The same client period cannot be invoiced twice', 'error', sqlerrm, true);
end;
$$;

do $$
begin
  perform public.reopen_timesheet('30000000-0000-4000-a000-00000000000a', 'Testing');
  insert into rls_results (test, expected, actual, passed)
  values ('An invoiced timesheet cannot be reopened', 'error', 'reopened', false);
exception when others then
  insert into rls_results (test, expected, actual, passed)
  values ('An invoiced timesheet cannot be reopened', 'error', sqlerrm, true);
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Report and roll back
-- ---------------------------------------------------------------------------------------------
reset role;

do $$
begin
  raise exception 'RLS TEST RESULTS (% of % passed): %',
    (select count(*) from rls_results where passed),
    (select count(*) from rls_results),
    (select json_agg(json_build_object('n', n, 'passed', passed, 'test', test, 'expected', expected, 'actual', actual) order by n)
       from rls_results);
end;
$$;

rollback;
