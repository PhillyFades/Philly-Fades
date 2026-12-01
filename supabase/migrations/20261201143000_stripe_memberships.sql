-- Stores the Stripe customer and subscription beside the membership so a
-- renewal, failed payment, cancellation, or dispute updates the same plan.

alter table public.membership_signups
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists billing_consent_at timestamptz,
  add column if not exists billing_terms_version text;

create table if not exists public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

alter table public.stripe_events enable row level security;

comment on column public.membership_signups.billing_consent_at is
  'When the member accepted the monthly price and the online cancellation terms.';
