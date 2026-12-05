-- 012_stripe_events_policy: make "server only" explicit for stripe_events.
-- Signed-in users have no privileges on this table anyway; this policy states the intent and
-- clears the security advisor's "RLS enabled, no policy" notice. The secret key bypasses RLS.
create policy stripe_events_server_only on public.stripe_events
  for select to authenticated
  using (false);
