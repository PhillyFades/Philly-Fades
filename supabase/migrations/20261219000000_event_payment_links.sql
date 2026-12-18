-- Payment links for event requests. The desk enters the quote (often for a broker
-- booking on someone's behalf) and makes a one-time Stripe payment link; the
-- webhook marks the request paid.

alter table public.event_inquiries
  add column if not exists payment_link_id text,
  add column if not exists payment_link_url text,
  add column if not exists payment_link_cents integer,
  add column if not exists amount_paid_cents integer,
  add column if not exists paid_at timestamptz;
