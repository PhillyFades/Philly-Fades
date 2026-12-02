-- Keeps a house call or membership visit tied to the Google Calendar event
-- created for it, so a later edit updates that event instead of adding another.

alter table public.bookings
  add column if not exists google_event_id text,
  add column if not exists google_event_url text;

comment on column public.bookings.google_event_id is
  'Google Calendar event id for this visit. Null until the desk Google account accepts it.';
