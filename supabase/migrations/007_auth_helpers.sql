-- 007_auth_helpers: role helpers, new-user trigger, notification helpers, approved_hours view,
-- get_my_placements().

-- 3.23 is_manager(): true when the current user's profile role is manager.
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
     where p.id = (select auth.uid()) and p.role = 'manager'
  );
$$;

-- 3.23 my_staff_id(): the staff record linked to the current user.
create or replace function public.my_staff_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.id from public.staff s where s.user_id = (select auth.uid());
$$;

-- 3.2 handle_new_user(): create the profile and link a staff record with the same email.
-- Supabase creates the auth user when an invite is generated, before the person accepts it,
-- so the staff record is marked 'invited' here and 'accepted' once the email is confirmed
-- (handle_user_confirmed below). A user created already confirmed is 'accepted' at once.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.app_role;
  v_name text;
begin
  v_role := case lower(coalesce(new.raw_app_meta_data ->> 'role', ''))
              when 'manager' then 'manager'::public.app_role
              else 'employee'::public.app_role
            end;
  v_name := coalesce(nullif(new.raw_app_meta_data ->> 'full_name', ''), nullif(new.raw_user_meta_data ->> 'full_name', ''), '');

  insert into public.profiles (id, role, full_name, email)
  values (new.id, v_role, v_name, lower(coalesce(new.email, '')));

  update public.staff s
     set user_id = new.id,
         invite_status = case when new.email_confirmed_at is not null then 'accepted'::public.invite_status
                              else 'invited'::public.invite_status end,
         invited_at = coalesce(s.invited_at, now())
   where s.email = lower(new.email)
     and s.user_id is null;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- When an invited user confirms their email (opens the invite link), mark the invite accepted.
create or replace function public.handle_user_confirmed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.staff s
     set invite_status = 'accepted'
   where s.user_id = new.id
     and s.invite_status <> 'accepted';
  return new;
end;
$$;

create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.handle_user_confirmed();

-- Profiles: only managers may change a role, and email always follows the login.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.id <> old.id then
    raise exception 'A profile id cannot change.' using errcode = 'check_violation';
  end if;
  -- auth.uid() is null for server code using the secret key, which may change anything.
  if (select auth.uid()) is not null then
    if new.role <> old.role and not public.is_manager() then
      raise exception 'Only a manager can change a role.' using errcode = 'insufficient_privilege';
    end if;
    if new.email <> old.email then
      raise exception 'Email is managed by the login and cannot be changed here.' using errcode = 'insufficient_privilege';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- Queue one notification: an email (status queued, sent by the app's email module) and,
-- when the recipient has a login, an in-app message for the bell.
create or replace function public.queue_notification(
  p_profile_id uuid,
  p_email text,
  p_type public.notification_type,
  p_subject text,
  p_body text,
  p_link_path text default null,
  p_related_table text default null,
  p_related_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_email is not null then
    insert into public.notifications (recipient_profile_id, recipient_email, channel, type, subject, body, link_path,
                                      related_table, related_id, status, next_attempt_at)
    values (p_profile_id, p_email, 'email', p_type, p_subject, p_body, p_link_path,
            p_related_table, p_related_id, 'queued', now());
  end if;
  if p_profile_id is not null then
    insert into public.notifications (recipient_profile_id, recipient_email, channel, type, subject, body, link_path,
                                      related_table, related_id, status, sent_at)
    values (p_profile_id, null, 'in_app', p_type, p_subject, p_body, p_link_path,
            p_related_table, p_related_id, 'sent', now());
  end if;
end;
$$;

-- Queue the same notification for every manager.
create or replace function public.notify_managers(
  p_type public.notification_type,
  p_subject text,
  p_body text,
  p_link_path text default null,
  p_related_table text default null,
  p_related_id uuid default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_manager record;
  v_count integer := 0;
begin
  for v_manager in select p.id, p.email from public.profiles p where p.role = 'manager' loop
    perform public.queue_notification(v_manager.id, v_manager.email, p_type, p_subject, p_body,
                                      p_link_path, p_related_table, p_related_id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- Queue a notification for the employee behind a staff record (email always; in-app if they have a login).
create or replace function public.notify_staff(
  p_staff_id uuid,
  p_type public.notification_type,
  p_subject text,
  p_body text,
  p_link_path text default null,
  p_related_table text default null,
  p_related_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_staff public.staff%rowtype;
begin
  select * into v_staff from public.staff where id = p_staff_id;
  if found then
    perform public.queue_notification(v_staff.user_id, v_staff.email, p_type, p_subject, p_body,
                                      p_link_path, p_related_table, p_related_id);
  end if;
end;
$$;

-- 3.23 approved_hours: one row per approved entry. Payroll, billing, utilisation and reports all
-- read from here, so "approved hours" means one thing everywhere. security_invoker means each
-- user only sees rows their own RLS allows.
create view public.approved_hours
with (security_invoker = true) as
select
  e.id as entry_id,
  e.work_date,
  e.hours,
  t.staff_id,
  t.client_id,
  t.placement_id,
  e.timesheet_id,
  e.invoice_line_id,
  e.payroll_line_id
from public.timesheet_entries e
join public.timesheets t on t.id = e.timesheet_id
where t.status = 'approved';

revoke all on public.approved_hours from public, anon, authenticated;
grant select on public.approved_hours to authenticated, service_role;

-- 3.23 get_my_placements(): the current employee's placements. No rates, no contact details.
create or replace function public.get_my_placements()
returns table (
  placement_id uuid,
  client_business_name text,
  client_city text,
  role_title text,
  status public.placement_status,
  start_date date,
  end_date date,
  expected_weekly_hours numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, c.business_name, c.city, p.role_title, p.status, p.start_date, p.end_date, p.expected_weekly_hours
    from public.placements p
    join public.clients c on c.id = p.client_id
   where p.staff_id = public.my_staff_id()
   order by p.start_date desc;
$$;
