-- Buzz Boxx PXV admin passkeys and remembered devices.
-- Not applied by the app. Run this file in the Supabase SQL editor when you are ready.
-- Service role only. RLS is on and there are no policies, so anon and authenticated cannot read or write.

create table public.admin_passkeys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  credential_id text not null,
  public_key text not null,
  counter bigint not null default 0,
  transports text[] not null default '{}',
  device_name text not null default '',
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  constraint admin_passkeys_credential_id_unique unique (credential_id),
  constraint admin_passkeys_credential_len check (char_length(credential_id) between 1 and 512),
  constraint admin_passkeys_public_key_len check (char_length(public_key) between 1 and 8192),
  constraint admin_passkeys_name_len check (char_length(device_name) <= 80),
  constraint admin_passkeys_counter_nonnegative check (counter >= 0)
);

comment on table public.admin_passkeys is
  'WebAuthn passkeys for admin sign-in. The relying party id is the request host, not a fixed domain.';

create index admin_passkeys_user_idx on public.admin_passkeys (user_id, created_at desc);

create table public.admin_webauthn_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  challenge text not null,
  kind text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint admin_webauthn_challenges_kind_check check (kind in ('registration', 'authentication')),
  constraint admin_webauthn_challenges_challenge_len check (char_length(challenge) between 1 and 512)
);

comment on table public.admin_webauthn_challenges is
  'Single-use WebAuthn challenges. Expired rows can be deleted.';

create index admin_webauthn_challenges_expires_idx on public.admin_webauthn_challenges (expires_at);

create table public.admin_trusted_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default '',
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  constraint admin_trusted_devices_label_len check (char_length(label) <= 80),
  constraint admin_trusted_devices_agent_len check (char_length(user_agent) <= 200)
);

comment on table public.admin_trusted_devices is
  'Browsers an admin chose to remember. The cookie stores a signed id; this row can revoke it.';

create index admin_trusted_devices_user_idx on public.admin_trusted_devices (user_id, created_at desc);

alter table public.admin_passkeys enable row level security;
alter table public.admin_passkeys force row level security;
revoke all on table public.admin_passkeys from public, anon, authenticated;

alter table public.admin_webauthn_challenges enable row level security;
alter table public.admin_webauthn_challenges force row level security;
revoke all on table public.admin_webauthn_challenges from public, anon, authenticated;

alter table public.admin_trusted_devices enable row level security;
alter table public.admin_trusted_devices force row level security;
revoke all on table public.admin_trusted_devices from public, anon, authenticated;
