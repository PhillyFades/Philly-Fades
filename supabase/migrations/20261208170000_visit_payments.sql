-- Card on file and payment status for each home visit. The client saves a card
-- through Stripe when booking; the desk charges the confirmed total after the visit.

alter table public.bookings
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_payment_method_id text,
  add column if not exists card_brand text,
  add column if not exists card_last4 text,
  add column if not exists card_exp text,
  add column if not exists card_saved_at timestamptz,
  add column if not exists payment_status text not null default 'none',
  add column if not exists stripe_payment_intent_id text,
  add column if not exists amount_paid_cents integer,
  add column if not exists paid_at timestamptz,
  add column if not exists payment_error text;

create index if not exists bookings_stripe_payment_intent_idx on public.bookings (stripe_payment_intent_id);
