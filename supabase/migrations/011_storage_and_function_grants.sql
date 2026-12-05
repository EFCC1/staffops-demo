-- 011_storage_and_function_grants: private invoices bucket, and execute privileges on functions.

-- 3.22 Storage: private bucket for invoice PDFs (object name {invoice_id}.pdf). Managers can read
-- them; server code uploads with the secret key, which bypasses these rules.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invoices', 'invoices', false, 5242880, array['application/pdf'])
on conflict (id) do nothing;

create policy "Managers can read invoice PDFs"
  on storage.objects for select to authenticated
  using (bucket_id = 'invoices' and (select public.is_manager()));

-- Functions: nobody may run any function in public by default...
do $$
declare
  v_fn record;
begin
  for v_fn in
    select p.oid::regprocedure as sig
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prokind = 'f'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', v_fn.sig);
    execute format('grant execute on function %s to service_role', v_fn.sig);
  end loop;
end;
$$;

-- ...then signed-in users get exactly the functions the app calls. Each one checks the caller's
-- role and the record's status itself. is_manager() and my_staff_id() are used inside RLS policies,
-- so signed-in users must be able to run them.
grant execute on function
  public.is_manager(),
  public.my_staff_id(),
  public.get_my_placements(),
  public.save_timesheet(uuid, jsonb, text),
  public.submit_timesheet(uuid),
  public.approve_timesheet(uuid),
  public.reject_timesheet(uuid, text),
  public.reopen_timesheet(uuid, text),
  public.create_placement(uuid, uuid, text, date, numeric, public.billing_type, numeric, numeric, date),
  public.generate_invoice(uuid, date, date),
  public.generate_payroll_run(public.pay_frequency, date, date),
  public.set_payroll_adjustment(uuid, numeric, text),
  public.approve_payroll_run(uuid),
  public.mark_payroll_paid(uuid, date, text),
  public.record_manual_payment(uuid, numeric, date, public.payment_method, text, text),
  public.reverse_payment(uuid, text),
  public.cancel_invoice(uuid, text)
to authenticated;
