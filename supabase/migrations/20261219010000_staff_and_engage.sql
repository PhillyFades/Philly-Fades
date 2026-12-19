-- Staff profiles for event dispatch, plus contacts and sent promos for Engage.
-- Paste into Supabase: SQL Editor, New query, then Run. Safe to run more than once.

create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  phone text not null default '',
  email text,
  skills text[] not null default '{}',
  auto_offers boolean not null default true,
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

-- Staff ids already texted about this event, so nobody gets the same offer twice.
alter table public.event_inquiries
  add column if not exists offered_staff uuid[] not null default '{}';

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  phone text not null default '',
  email text not null default '',
  opted_out boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('sms', 'email', 'both')),
  subject text,
  body text not null,
  sent_count integer not null default 0,
  failed_count integer not null default 0,
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['staff', 'contacts', 'campaigns'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_admin_all', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_admin_all', t);
  end loop;
end $$;
