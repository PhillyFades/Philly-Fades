-- Homebound dispatch intake.
-- Every out-of-shop booking now records the qualifying reason, the service
-- address type, when the client or caregiver certification was given, and
-- the barber license number at the time of dispatch.
-- Additive only: existing rows keep null in the new columns.

alter table public.bookings
  add column if not exists qualifying_reason text,
  add column if not exists service_address_type text,
  add column if not exists attested_at timestamptz,
  add column if not exists attestation_text text,
  add column if not exists barber_license text;

alter table public.bookings
  drop constraint if exists bookings_qualifying_reason_check,
  add constraint bookings_qualifying_reason_check check (
    qualifying_reason is null or qualifying_reason in (
      'chronic_illness',
      'physical_disability',
      'post_surgical',
      'sensory_neurodivergent',
      'facility_confinement'
    )
  ),
  drop constraint if exists bookings_service_address_type_check,
  add constraint bookings_service_address_type_check check (
    service_address_type is null or service_address_type in (
      'private_residence',
      'hospital_room',
      'assisted_living',
      'rehab_center'
    )
  );

alter table public.membership_signups
  add column if not exists qualifying_reason text,
  add column if not exists service_address_type text;

create index if not exists bookings_qualifying_reason_idx on public.bookings (qualifying_reason);

comment on column public.bookings.qualifying_reason is 'Eligibility category chosen at intake. Required for new bookings.';
comment on column public.bookings.attested_at is 'When the client or caregiver certification was checked.';
comment on column public.bookings.barber_license is 'Barber license number at dispatch. Null until the owner supplies it.';

-- Replace the public copy only where it still holds the old default text.
update public.site_copy set value = 'Barber care for people who can’t get to the' where key = 'home.hero.lead' and value = 'We come to';
update public.site_copy set value = 'shop' where key = 'home.hero.accent' and value = 'you';
update public.site_copy set value = 'Philly Fades Buzz Boxx is a licensed mobile and homebound barber service led by Mike Webb Jr. Visits go to private residences, hospitals, assisted living facilities, and rehab centers across Philadelphia, Montgomery, and Chester Counties.' where key = 'home.hero.subheadline' and value = 'Philly Fades Buzz Boxx is Mike Webb Jr.’s house-call chair. Memberships and house calls happen in the home. The van is for community days and events across Philadelphia, Montgomery, and Chester Counties.';
update public.site_copy set value = 'Recurring visits for eligible clients who need a barber on a regular schedule. Every plan goes through the same eligibility intake and certification as a single visit.' where key = 'home.memberships.intro' and value = 'Recurring house-call cuts for one person or a household. Priority windows, beard and lineup work, and family add-ons as the plan grows. Mike confirms the visit before anyone is charged.';
update public.site_copy set value = 'School, National Guard, foundation, and Adopt-a-Box days run under an organizational or sponsorship agreement, not as individual paid bookings.' where key = 'home.events.intro' and value = 'The van can sit for one slot or several, back-to-back or overlapping. Barber count, setup, and price are worked out with Mike after the inquiry.';
update public.site_copy set value = 'Facilities, schools, veteran and National Guard units, shelters, foundations, and agencies bring Mike in for the people they serve under an organizational agreement.' where key = 'programs.intro' and value = 'Senior buildings, shelters, schools, veteran groups, case managers, nonprofits, and event organizers call Mike Webb Jr. when a haircut would help and getting to a shop is the hard part. He sets up where you already are.';
