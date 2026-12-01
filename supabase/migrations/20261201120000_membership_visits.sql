-- Links a house call to the membership it draws from, and stores that plan's
-- monthly visit count. The public booking form, the membership form, and the
-- admin calendar all use this link. Run it in the Supabase SQL editor.

alter table public.bookings
  add column if not exists membership_id uuid references public.membership_signups (id) on delete set null;

create index if not exists bookings_membership_id_idx on public.bookings (membership_id);

alter table public.membership_signups
  add column if not exists visits_per_month integer;

alter table public.membership_signups
  drop constraint if exists membership_visits_per_month_check;

alter table public.membership_signups
  add constraint membership_visits_per_month_check
  check (visits_per_month is null or visits_per_month between 1 and 31);

comment on column public.bookings.membership_id is
  'Membership this house call draws from. The calendar and the monthly visit count use it.';

comment on column public.membership_signups.visits_per_month is
  'House calls included in the current month. The Lineup is 1, The Rotation is 2, The Residence is 4.';
