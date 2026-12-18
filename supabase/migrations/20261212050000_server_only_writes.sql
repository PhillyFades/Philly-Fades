-- Every public form saves through the server, which validates the input and
-- uses the service role key. The public key no longer needs to write any table,
-- so a request made straight to the REST API cannot skip those checks.
drop policy if exists bookings_public_insert on public.bookings;
drop policy if exists membership_signups_public_insert on public.membership_signups;
drop policy if exists event_inquiries_public_insert on public.event_inquiries;
drop policy if exists community_referrals_public_insert on public.community_referrals;
drop policy if exists vendor_intakes_public_insert on public.vendor_intakes;

-- RLS policies call is_admin() as the signed-in user, so authenticated keeps it.
-- Nobody needs to call either function over the REST API.
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
