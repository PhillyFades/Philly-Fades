-- The public intake no longer asks for a county; the street address is enough.
alter table public.bookings alter column service_county drop not null;
alter table public.membership_signups alter column service_county drop not null;
