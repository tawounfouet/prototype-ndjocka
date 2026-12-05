-- NDJOCKA - Phase 1 authentication and authorization foundation.
-- Requires a NEW, dedicated Supabase project. Apply after reviewing in the SQL editor.
-- No financial transactions or association records are created here.
-- User identities are managed by Supabase Auth (auth.users), not this table.

begin;

create table if not exists public.ndjocka_access (
    user_id uuid primary key references auth.users (id) on delete cascade,
    role text not null check (role in ('admin', 'member')),
    status text not null default 'pending' check (status in ('pending', 'active', 'suspended')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- Deny database access by default. Allow an authenticated user to read only
-- their own role assignment. Never grant INSERT/UPDATE/DELETE to the browser.
alter table public.ndjocka_access enable row level security;
alter table public.ndjocka_access force row level security;

revoke all on table public.ndjocka_access from public, anon, authenticated;
grant select on table public.ndjocka_access to authenticated;

drop policy if exists ndjocka_access_read_own on public.ndjocka_access;
create policy ndjocka_access_read_own
  on public.ndjocka_access
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Do not create client-writable role policies, triggers based on raw_user_meta_data,
-- public signup-to-admin, or a built-in administrator password.
-- Initial administrator role must be granted by a trusted operator manually
-- after verifying the exact auth.users identity in the Supabase dashboard.

commit;
