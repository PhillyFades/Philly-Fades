-- Buzz Boxx PXV admin sign-in attempts.
-- Not applied by the app. Run this file in the Supabase SQL editor when you are ready.
-- Service role only. RLS is on and there are no policies, so anon and authenticated cannot read or write.

create table public.admin_login_attempts (
  id uuid primary key default gen_random_uuid(),
  email text not null default '',
  ip text not null,
  success boolean not null default false,
  reason text not null default '',
  created_at timestamptz not null default now(),
  constraint admin_login_attempts_email_len check (char_length(email) <= 160),
  constraint admin_login_attempts_ip_len check (char_length(ip) between 1 and 64),
  constraint admin_login_attempts_reason_len check (char_length(reason) <= 40)
);

comment on table public.admin_login_attempts is
  'Password and passkey sign-in attempts. Written only with the service role.';

create index admin_login_attempts_email_created_idx
  on public.admin_login_attempts (email, created_at desc);

create index admin_login_attempts_ip_created_idx
  on public.admin_login_attempts (ip, created_at desc);

alter table public.admin_login_attempts enable row level security;
alter table public.admin_login_attempts force row level security;
revoke all on table public.admin_login_attempts from public, anon, authenticated;
