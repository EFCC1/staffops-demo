-- supabase/seed.sql: the StaffOps demo data, written into the real database.
--
-- Same people and businesses as the original demo: 18 staff, 8 clients, 17 placements with
-- billing, 14 weeks of timesheets (31 Aug to 30 Nov 2026), monthly invoices with payments, and
-- 6 weeks of automation runs. Everything that has an app function is created through it
-- (create_placement, save_timesheet, submit_timesheet, approve_timesheet, reject_timesheet,
-- generate_invoice, record_manual_payment), so the totals are worked out by the same code the
-- app uses. Afterwards the timestamps are moved back to when each step "happened".
--
-- Run once, on an empty database, after `npm run create-demo-users`. It runs as one block, so
-- it either fully succeeds or changes nothing. The random numbers are seeded, so every run
-- produces the same data.
--
-- Clients are fictional. Any resemblance to real businesses is accidental.

do $seed$
declare
  c_tz constant text := 'Europe/London';
  c_current_week constant date := '2026-11-30';
  c_run_cutoff constant timestamptz := '2026-12-04 09:00:00+00';

  v_manager uuid;
  v_employee uuid;
  v_manager_claims text;

  s record;
  m record;
  cl record;
  w date;
  i int;
  v_day date;
  v_hours numeric;
  v_entries jsonb;
  v_plan text;
  v_missing_from int;
  v_ts uuid;
  v_last_day int;
  v_sub timestamptz;
  v_app timestamptz;
  v_inv uuid;
  v_paid_on date;
  v_balance numeric(12,2);
  v_number text;
  v_slot timestamptz;
  v_n int;
  v_status public.run_status;
  v_error text;
begin
  -- -------------------------------------------------------------------------------------------
  -- 0. Safety checks
  -- -------------------------------------------------------------------------------------------
  if exists (select 1 from public.staff) or exists (select 1 from public.clients) then
    raise exception 'The database already has staff or clients. The seed only runs on an empty database.';
  end if;

  select id into v_manager from public.profiles where email = 'demo.manager@staffops.demo' and role = 'manager';
  select id into v_employee from public.profiles where email = 'demo.employee@staffops.demo';
  if v_manager is null or v_employee is null then
    raise exception 'The demo accounts are missing. Run npm run create-demo-users first.';
  end if;
  v_manager_claims := json_build_object('sub', v_manager, 'role', 'authenticated')::text;

  perform setseed(0.20261204);

  -- History rows are permanent. Only the seed may move their timestamps back, so these two
  -- guards are switched off for this block and switched on again at the end.
  alter table public.timesheet_events disable trigger timesheet_events_no_change;
  alter table public.payments disable trigger payments_no_change;

  -- Start as trusted server code (no signed-in user).
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '', true);

  -- -------------------------------------------------------------------------------------------
  -- 1. Clients
  -- -------------------------------------------------------------------------------------------
  create temp table _seed_clients (
    code text primary key, id uuid, business_name text, contact_name text, contact_email text,
    address_line1 text, city text, postcode text, rate numeric(10,2), since date
  ) on commit drop;

  insert into _seed_clients (code, business_name, contact_name, contact_email, address_line1, city, postcode, rate, since) values
    ('cl-01', 'Hartley & Moss Accountants', 'Rachel Hartley',  'rachel@hartleymoss-demo.co.uk',        '14 King Street',        'Manchester', 'M2 4LQ',  22, '2025-03-03'),
    ('cl-02', 'Pennine Property Lettings',  'Gareth Whitfield','gareth@penninelettings-demo.co.uk',    '8 Park Square East',    'Leeds',      'LS1 2NE', 15, '2025-06-02'),
    ('cl-03', 'Brightwell Dental Group',    'Priya Lambert',   'priya@brightwelldental-demo.co.uk',    '22 Queen Square',       'Bristol',    'BS1 4ND', 20, '2025-09-01'),
    ('cl-04', 'Kestrel Digital',            'Tom Ellery',      'tom@kestreldigital-demo.co.uk',        '3 Leonard Street',      'London',     'EC2A 4AQ',32, '2024-11-04'),
    ('cl-05', 'Northgate Logistics',        'Sandra Okafor',   'sandra@northgatelogistics-demo.co.uk', 'Unit 6, Tyburn Road',   'Birmingham', 'B24 8HJ', 30, '2026-02-02'),
    ('cl-06', 'Mersey Craft Ales',          'Liam Doherty',    'liam@merseycraftales-demo.co.uk',      '41 Jamaica Street',     'Liverpool',  'L1 0AH',  16, '2025-10-06'),
    ('cl-07', 'Steel City Physio',          'Hannah Brook',    'hannah@steelcityphysio-demo.co.uk',    '120 Ecclesall Road',    'Sheffield',  'S11 8HY', 15, '2026-04-06'),
    ('cl-08', 'Ashworth & Pike Builders',   'Dave Ashworth',   'dave@ashworthpike-demo.co.uk',         '9 Bradshawgate',        'Bolton',     'BL1 1HJ', 15, '2026-01-12');

  for cl in select * from _seed_clients order by code loop
    insert into public.clients (business_name, contact_name, contact_email, billing_email, address_line1, city, postcode,
                                billing_frequency, payment_terms_days, created_at)
    values (cl.business_name, cl.contact_name, cl.contact_email, cl.contact_email, cl.address_line1, cl.city, cl.postcode,
            'monthly', 14, (cl.since + time '09:00') at time zone c_tz)
    returning id into v_inv;
    update _seed_clients set id = v_inv where code = cl.code;
  end loop;

  -- -------------------------------------------------------------------------------------------
  -- 2. Staff (all invented, based in Pakistan, working UK hours)
  -- -------------------------------------------------------------------------------------------
  create temp table _seed_staff (
    code text primary key, id uuid, placement_id uuid, full_name text, job_title text, client_code text,
    start_date date, weekly_hours numeric(5,2), pay_rate numeric(10,2), status public.employment_status, email text
  ) on commit drop;

  insert into _seed_staff (code, full_name, job_title, client_code, start_date, weekly_hours, pay_rate, status, email) values
    ('st-01', 'Bilal Siddiqui', 'Software Developer', 'cl-04', '2024-11-04', 40, 18, 'active',     'bilal.siddiqui@staffops-demo.com'),
    ('st-02', 'Hamza Qureshi',  'Software Developer', 'cl-04', '2025-02-10', 40, 17, 'active',     'hamza.qureshi@staffops-demo.com'),
    ('st-03', 'Zainab Malik',   'Software Developer', 'cl-04', '2025-07-07', 40, 16, 'active',     'zainab.malik@staffops-demo.com'),
    ('st-04', 'Usman Tariq',    'Software Developer', 'cl-04', '2026-11-16', 40, 15, 'onboarding', 'usman.tariq@staffops-demo.com'),
    ('st-05', 'Faisal Raza',    'Software Developer', 'cl-05', '2026-02-02', 40, 17, 'active',     'faisal.raza@staffops-demo.com'),
    ('st-06', 'Sana Iqbal',     'Bookkeeper',         'cl-01', '2025-03-03', 40, 10, 'active',     'sana.iqbal@staffops-demo.com'),
    ('st-07', 'Imran Chaudhry', 'Bookkeeper',         'cl-03', '2025-09-01', 40, 10, 'active',     'imran.chaudhry@staffops-demo.com'),
    ('st-08', 'Mariam Aslam',   'Bookkeeper',         'cl-06', '2025-10-06', 40, 10, 'active',     'mariam.aslam@staffops-demo.com'),
    ('st-09', 'Kashif Mirza',   'Bookkeeper',         'cl-07', '2026-04-06', 30, 10, 'active',     'kashif.mirza@staffops-demo.com'),
    ('st-10', 'Nadia Hussain',  'Accountant',         'cl-01', '2025-03-03', 40, 14, 'active',     'nadia.hussain@staffops-demo.com'),
    ('st-11', 'Omar Farooq',    'Accountant',         'cl-01', '2025-08-04', 40, 13, 'active',     'omar.farooq@staffops-demo.com'),
    ('st-12', 'Hira Sheikh',    'Accountant',         'cl-03', '2025-09-01', 30, 13, 'active',     'hira.sheikh@staffops-demo.com'),
    -- Ayesha Khan is the person behind the "View demo as employee" button.
    ('st-13', 'Ayesha Khan',    'Virtual Assistant',  'cl-02', '2025-06-02', 40,  7, 'active',     'demo.employee@staffops.demo'),
    ('st-14', 'Fatima Noor',    'Virtual Assistant',  'cl-02', '2025-11-03', 20,  7, 'active',     'fatima.noor@staffops-demo.com'),
    ('st-15', 'Rabia Anwar',    'Virtual Assistant',  'cl-06', '2025-10-06', 40,  7, 'active',     'rabia.anwar@staffops-demo.com'),
    ('st-16', 'Sadia Rehman',   'Virtual Assistant',  'cl-07', '2026-11-30', 40,  7, 'onboarding', 'sadia.rehman@staffops-demo.com'),
    ('st-17', 'Zara Javed',     'Virtual Assistant',  'cl-08', '2026-01-12', 40,  7, 'on_leave',   'zara.javed@staffops-demo.com'),
    ('st-18', 'Mehwish Akhtar', 'Virtual Assistant',  null,    '2026-05-11', 40,  7, 'active',     'mehwish.akhtar@staffops-demo.com');

  for s in select * from _seed_staff order by code loop
    insert into public.staff (full_name, email, job_title, employment_status, start_date, expected_weekly_hours,
                              pay_type, pay_frequency, hourly_pay_rate, created_at)
    values (s.full_name, s.email, s.job_title, s.status, s.start_date, s.weekly_hours,
            'hourly', 'monthly', s.pay_rate, (s.start_date - 14 + time '10:00') at time zone c_tz)
    returning id into v_inv;
    update _seed_staff set id = v_inv where code = s.code;
  end loop;

  -- Link Ayesha to the demo employee login.
  update public.staff
     set user_id = v_employee, invite_status = 'accepted', invited_at = ('2025-05-26 10:00'::timestamp at time zone c_tz)
   where email = 'demo.employee@staffops.demo';
  update public.profiles set full_name = 'Ayesha Khan' where id = v_employee;

  -- -------------------------------------------------------------------------------------------
  -- 3. Placements, each with its billing row (create_placement)
  -- -------------------------------------------------------------------------------------------
  for s in select st.*, c.id as client_id, c.rate from _seed_staff st join _seed_clients c on c.code = st.client_code order by st.code loop
    v_inv := public.create_placement(s.id, s.client_id, s.job_title, s.start_date, s.weekly_hours, 'hourly', s.rate, null, null);
    update _seed_staff set placement_id = v_inv where code = s.code;
    update public.placements set created_at = (s.start_date - 7 + time '11:00') at time zone c_tz where id = v_inv;
  end loop;

  -- -------------------------------------------------------------------------------------------
  -- 4. Timesheets, 31 Aug to 30 Nov 2026
  --    Past weeks: submitted on Friday afternoon, approved the next Monday morning.
  --    Ayesha's week of 23 Nov was returned with a reason.
  --    This week (30 Nov): most submitted on Thursday; three late (days missing), two drafts.
  --    Friday 4 Dec is not worked yet, and Zara is on leave all week.
  -- -------------------------------------------------------------------------------------------
  for s in select * from _seed_staff where placement_id is not null order by code loop
    for w in select d::date from generate_series(date '2026-08-31', c_current_week, interval '7 days') d loop
      continue when w < s.start_date;
      continue when w = c_current_week and s.code = 'st-17';

      v_missing_from := null;
      if w = c_current_week then
        v_plan := case s.code when 'st-13' then 'late' when 'st-08' then 'late' when 'st-02' then 'late'
                              when 'st-03' then 'draft' when 'st-11' then 'draft' else 'submitted' end;
        v_missing_from := case s.code when 'st-13' then 2 when 'st-08' then 1 when 'st-02' then 3 end;
      elsif w = date '2026-11-23' and s.code = 'st-13' then
        v_plan := 'rejected';
      else
        v_plan := 'approved';
      end if;

      -- Daily hours, Monday to Friday.
      v_entries := '[]'::jsonb;
      v_last_day := 0;
      for i in 0..4 loop
        v_day := w + i;
        continue when v_day = date '2026-08-31';                       -- bank holiday
        continue when w = c_current_week and i = 4;                     -- Friday not worked yet
        continue when v_missing_from is not null and i >= v_missing_from;

        if s.code = 'st-05' and w >= date '2026-11-09' then
          -- Northgate Logistics cut Faisal's work from 9 Nov.
          v_hours := (array[4, 4.5, 4.5, 5])[1 + floor(random() * 4)::int];
        elsif random() < 0.015 then
          continue;                                                     -- occasional day of leave
        elsif s.weekly_hours / 5 >= 8 then
          v_hours := (array[7.5, 8, 8, 8, 8, 8.5])[1 + floor(random() * 6)::int];
        elsif s.weekly_hours / 5 >= 6 then
          v_hours := (array[5.5, 6, 6, 6, 6.5])[1 + floor(random() * 5)::int];
        else
          v_hours := (array[3.5, 4, 4, 4, 4.5])[1 + floor(random() * 5)::int];
        end if;

        -- The returned timesheet: Wednesday typed as 12 hours instead of 8.
        if v_plan = 'rejected' and i = 2 then
          v_hours := 12;
        end if;

        v_entries := v_entries || jsonb_build_object('work_date', v_day, 'hours', v_hours);
        v_last_day := i;
      end loop;

      -- The employee creates the week and saves their hours.
      insert into public.timesheets (placement_id, week_start) values (s.placement_id, w) returning id into v_ts;
      perform public.save_timesheet(v_ts, v_entries, null);

      update public.timesheets set created_at = (w + time '09:00') at time zone c_tz where id = v_ts;
      update public.timesheet_events set created_at = (w + time '09:00') at time zone c_tz
       where timesheet_id = v_ts and action = 'created';
      update public.timesheet_events set created_at = (w + v_last_day + time '17:30') at time zone c_tz
       where timesheet_id = v_ts and action = 'saved';

      continue when v_plan in ('late', 'draft');

      -- Submit.
      if w = c_current_week then
        v_sub := (date '2026-12-03' + make_time(12 + floor(random() * 2)::int, (array[5, 20, 35, 50])[1 + floor(random() * 4)::int], 0)) at time zone c_tz;
      else
        v_sub := (w + 4 + make_time(15 + floor(random() * 3)::int, (array[0, 10, 25, 40, 55])[1 + floor(random() * 5)::int], 0)) at time zone c_tz;
      end if;
      perform public.submit_timesheet(v_ts);
      update public.timesheets set submitted_at = v_sub where id = v_ts;
      update public.timesheet_events set created_at = v_sub where timesheet_id = v_ts and action = 'submitted';
      update public.timesheet_events set created_at = v_sub - interval '5 minutes' where timesheet_id = v_ts and action = 'saved';

      continue when v_plan = 'submitted';

      -- A manager approves or returns it.
      perform set_config('request.jwt.claims', v_manager_claims, true);
      if v_plan = 'rejected' then
        v_app := ('2026-11-30 09:20'::timestamp) at time zone c_tz;
        perform public.reject_timesheet(v_ts,
          'Wednesday shows 12 hours. Check the hours for that day and submit the timesheet again.');
        update public.timesheets set rejected_at = v_app where id = v_ts;
        update public.timesheet_events set created_at = v_app where timesheet_id = v_ts and action = 'rejected';
      else
        v_app := (w + 7 + make_time(9 + floor(random() * 2)::int, (array[5, 15, 30, 45])[1 + floor(random() * 4)::int], 0)) at time zone c_tz;
        perform public.approve_timesheet(v_ts);
        update public.timesheets set approved_at = v_app where id = v_ts;
        update public.timesheet_events set created_at = v_app where timesheet_id = v_ts and action = 'approved';
      end if;
      perform set_config('request.jwt.claims', '', true);
    end loop;
  end loop;

  -- -------------------------------------------------------------------------------------------
  -- 5. Invoices and payments
  --    One invoice per client per billing month (every week whose Friday falls in the month).
  --    September and October are paid, except Pennine's October invoice (overdue).
  --    November was issued on 1 Dec; only Kestrel Digital has paid so far.
  -- -------------------------------------------------------------------------------------------
  perform setval('public.invoice_number_seq', 120, true);   -- first invoice is INV-2026-0121

  for m in
    select * from (values
      (date '2026-08-31', date '2026-09-25', date '2026-09-29', date '2026-10-05', date '2026-10-13'),
      (date '2026-09-28', date '2026-10-30', date '2026-11-03', date '2026-11-09', date '2026-11-17'),
      (date '2026-11-02', date '2026-11-27', date '2026-12-01', null::date,        null::date)
    ) as t(period_start, period_end, issue_date, paid_from, paid_to)
    order by 1
  loop
    for cl in select * from _seed_clients order by code loop
      -- The draft-invoice job runs as server code.
      v_inv := public.generate_invoice(cl.id, m.period_start, m.period_end);
      continue when v_inv is null;

      -- Sending: the invoice gets its issue and due dates (Phase 7 builds the real send step).
      update public.invoices
         set status = 'sent', issue_date = m.issue_date, due_date = m.issue_date + 14,
             sent_at = (m.issue_date + time '09:05') at time zone c_tz,
             created_at = (m.issue_date + time '06:00') at time zone c_tz
       where id = v_inv
       returning invoice_number into v_number;
      perform public.refresh_invoice(v_inv);

      v_paid_on := null;
      if m.paid_from is not null and not (m.period_start = date '2026-09-28' and cl.code = 'cl-02') then
        v_paid_on := m.paid_from + floor(random() * (m.paid_to - m.paid_from + 1))::int;
      elsif m.paid_from is null and cl.code = 'cl-04' then
        v_paid_on := date '2026-12-03';
      end if;

      if v_paid_on is not null then
        select balance_due into v_balance from public.invoices where id = v_inv;
        perform set_config('request.jwt.claims', v_manager_claims, true);
        perform public.record_manual_payment(v_inv, v_balance, v_paid_on, 'bank_transfer', 'BACS ' || v_number, null);
        perform set_config('request.jwt.claims', '', true);
        update public.payments set created_at = (v_paid_on + time '11:40') at time zone c_tz where invoice_id = v_inv;
      end if;
    end loop;
  end loop;

  -- -------------------------------------------------------------------------------------------
  -- 6. Where things stand on 4 Dec
  -- -------------------------------------------------------------------------------------------
  -- Ashworth & Pike paused their placement while Zara is on leave.
  update public.clients set status = 'paused', paused_from = date '2026-11-30'
   where id = (select id from _seed_clients where code = 'cl-08');
  update public.placements set status = 'paused'
   where id = (select placement_id from _seed_staff where code = 'st-17');

  -- -------------------------------------------------------------------------------------------
  -- 7. Automation runs, 26 Oct to 4 Dec 09:00 (6 weeks). Weekly-report runs start in Phase 9,
  --    when reports exist.
  -- -------------------------------------------------------------------------------------------
  for v_day in select d::date from generate_series(date '2026-10-26', date '2026-12-04', interval '1 day') d loop

    -- email-retries: every 30 minutes. Almost always nothing to resend.
    for i in 0..47 loop
      v_slot := (v_day + make_time(i / 2, (i % 2) * 30, 0)) at time zone c_tz;
      exit when v_slot >= c_run_cutoff;
      v_n := case when random() < 0.02 then 1 else 0 end;
      if random() < 0.004 then
        v_status := 'error'; v_error := 'Could not reach the Resend API: the connection timed out after 10 seconds.';
      else
        v_status := 'success'; v_error := null;
      end if;
      insert into public.automation_runs (automation_key, trigger, status, started_at, finished_at, items_processed, output, error_message)
      values ('email-retries', 'schedule', v_status, v_slot, v_slot + make_interval(secs => 0.3 + random() * 1.2),
              case when v_status = 'success' then v_n else 0 end,
              case when v_status = 'success' then jsonb_build_object('summary', case v_n when 0 then 'No failed emails to resend' else 'Resent 1 email' end) end,
              v_error);
    end loop;

    -- n8n-sync: every 15 minutes. From 06:00 on 4 Dec the n8n API key stopped working.
    for i in 0..95 loop
      v_slot := (v_day + make_time(i / 4, (i % 4) * 15, 0)) at time zone c_tz;
      exit when v_slot >= c_run_cutoff;
      if v_slot >= ('2026-12-04 06:00'::timestamp at time zone c_tz) then
        v_status := 'error'; v_error := 'n8n returned 401 Unauthorized. Check N8N_API_KEY in the environment variables.';
      elsif random() < 0.003 then
        v_status := 'error'; v_error := 'n8n returned 503 Service Unavailable. The next check will try again.';
      else
        v_status := 'success'; v_error := null;
      end if;
      insert into public.automation_runs (automation_key, trigger, status, started_at, finished_at, items_processed, output, error_message)
      values ('n8n-sync', 'schedule', v_status, v_slot, v_slot + make_interval(secs => 0.6 + random() * 1.5),
              case when v_status = 'success' then 100 else 0 end,
              case when v_status = 'success' then jsonb_build_object('summary', 'Checked 100 n8n executions, no missed failures') end,
              v_error);
    end loop;

    -- generate-invoices: daily 06:00. Drafts were created on the issue days.
    v_slot := (v_day + time '06:00') at time zone c_tz;
    v_n := case when v_day in (date '2026-11-03', date '2026-12-01') then 8 else 0 end;
    insert into public.automation_runs (automation_key, trigger, status, started_at, finished_at, items_processed, output)
    values ('generate-invoices', 'schedule', 'success', v_slot, v_slot + make_interval(secs => case when v_n > 0 then 4 + random() * 3 else 0.4 + random() end),
            v_n, jsonb_build_object('summary', case when v_n > 0 then 'Created 8 draft invoices' else 'No billing periods ended' end));

    -- generate-payroll: daily 06:30. Payroll runs start in Phase 6.
    v_slot := (v_day + time '06:30') at time zone c_tz;
    insert into public.automation_runs (automation_key, trigger, status, started_at, finished_at, items_processed, output)
    values ('generate-payroll', 'schedule', 'success', v_slot, v_slot + make_interval(secs => 0.4 + random()),
            0, jsonb_build_object('summary', 'No pay periods ended'));

    -- invoice-overdue: daily 08:00. Pennine's October invoice fell due on 17 Nov.
    v_slot := (v_day + time '08:00') at time zone c_tz;
    if v_day = date '2026-12-04' then
      insert into public.automation_runs (automation_key, trigger, status, started_at, finished_at, items_processed, items_failed, output, error_message)
      values ('invoice-overdue', 'schedule', 'partial', v_slot, v_slot + make_interval(secs => 2.1),
              1, 1, jsonb_build_object('summary', 'Checked 1 overdue invoice, 1 reminder not sent'),
              'Resend returned 429 Too Many Requests for one reminder. It will be retried by Email retries.');
    else
      v_n := case when v_day in (date '2026-11-18', date '2026-11-24', date '2026-12-01') then 1 else 0 end;
      insert into public.automation_runs (automation_key, trigger, status, started_at, finished_at, items_processed, output)
      values ('invoice-overdue', 'schedule', 'success', v_slot, v_slot + make_interval(secs => 0.5 + random() * 1.5),
              v_n, jsonb_build_object('summary', case
                when v_day = date '2026-11-18' then 'Marked 1 invoice overdue and sent the first reminder'
                when v_n > 0 then 'Sent 1 overdue reminder'
                when v_day > date '2026-11-17' then 'Checked 1 overdue invoice, no reminder due today'
                else 'No overdue invoices' end));
    end if;

    -- timesheet-reminders: 09:00, Monday to Friday.
    if extract(isodow from v_day) <= 5 then
      v_slot := (v_day + time '09:00') at time zone c_tz;
      if v_slot < c_run_cutoff then
        v_n := case when extract(isodow from v_day) = 1 then floor(random() * 4)::int else 0 end;
        insert into public.automation_runs (automation_key, trigger, status, started_at, finished_at, items_processed, output)
        values ('timesheet-reminders', 'schedule', 'success', v_slot, v_slot + make_interval(secs => 1 + random() * 3),
                v_n, jsonb_build_object('summary', case v_n when 0 then 'No missing timesheets' when 1 then 'Sent 1 reminder' else 'Sent ' || v_n || ' reminders' end));
      end if;
    end if;
  end loop;

  -- -------------------------------------------------------------------------------------------
  -- 8. Tidy up
  -- -------------------------------------------------------------------------------------------
  -- The functions above queued real notifications (emails to the invented staff addresses and
  -- to every manager). They describe past events, so none of them should be sent.
  delete from public.notifications where created_at = now();

  alter table public.timesheet_events enable trigger timesheet_events_no_change;
  alter table public.payments enable trigger payments_no_change;
end
$seed$;
