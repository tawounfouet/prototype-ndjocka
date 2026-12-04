-- Version applied to dedicated Supabase project ndjocka-supabase.
-- Spreadsheet PII is imported separately through a trusted operator.
-- Never commit private member rows, building entry codes or Supabase secrets.

begin;
create table if not exists public.ndjocka_members (
  member_ref text primary key check (member_ref ~ '^M[0-9]{3}-[0-9]{2}$'),
  last_name text,
  first_name text,
  association_function text,
  contribution_reference_amount numeric(14,2) check (contribution_reference_amount >= 0),
  meal_reference_amount numeric(14,2) check (meal_reference_amount >= 0),
  phone_raw text,
  email text,
  address_number text,
  address_street_type text,
  address_street_name text,
  postal_code text,
  city text,
  joined_year integer check (joined_year between 1900 and 2100),
  guarantor_level_1 text,
  guarantor_level_2 text,
  guarantor_level_3 text,
  profile_complete_source boolean,
  source_spreadsheet_id text not null,
  source_sheet text not null,
  source_row integer not null check (source_row > 2),
  source_sha256 text not null,
  imported_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.ndjocka_members is 'NDJOCKA 2026 member directory imported from an authorized workbook. Does not grant Auth identity. Apartment/entry access codes are excluded.';
comment on column public.ndjocka_members.contribution_reference_amount is 'Value copied from workbook, NOT a received payment or balance; denomination/rules not inferred.';
comment on column public.ndjocka_members.meal_reference_amount is 'Value copied from workbook, NOT a collected payment.';
comment on column public.ndjocka_members.phone_raw is 'Phone as given, without guessing country calling code.';

alter table public.ndjocka_members enable row level security;
alter table public.ndjocka_members force row level security;
revoke all on table public.ndjocka_members from public, anon, authenticated;
grant select on table public.ndjocka_members to authenticated;

drop policy if exists ndjocka_members_admin_read on public.ndjocka_members;
create policy ndjocka_members_admin_read on public.ndjocka_members
for select to authenticated
using (
  exists (
    select 1 from public.ndjocka_access a
    where a.user_id = (select auth.uid())
      and a.role = 'admin'
      and a.status = 'active'
  )
);

-- No client INSERT/UPDATE/DELETE; no inferred relationship to auth.users.
commit;
