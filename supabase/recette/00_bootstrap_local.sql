-- NDJOCKA - PRIVATE TEST HARNESS ONLY
-- This creates synthetic roles and members in a disposable Postgres container.
-- NEVER apply to Supabase production or a database containing real users.
-- The target database is checked again by 10_loans_schema_local.sql.
BEGIN;

DO $check$
BEGIN
 IF current_database() <> 'ndjocka_loans_recette' THEN
   RAISE EXCEPTION 'REFUSED: bootstrap is only for ndjocka_loans_recette';
 END IF;
END;
$check$;

CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE SCHEMA auth;

CREATE TABLE auth.users (
  id uuid PRIMARY KEY
);

CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
LANGUAGE sql STABLE
AS $uid$
 SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
$uid$;

CREATE TABLE public.ndjocka_access (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id),
  role text NOT NULL CHECK (role IN ('admin', 'member')),
  status text NOT NULL CHECK (status IN ('pending', 'active', 'suspended'))
);

CREATE TABLE public.ndjocka_members (
  member_ref text PRIMARY KEY,
  first_name text,
  last_name text
);

INSERT INTO auth.users (id) VALUES
 ('11111111-1111-4111-8111-111111111111'),
 ('22222222-2222-4222-8222-222222222222'),
 ('33333333-3333-4333-8333-333333333333');

INSERT INTO public.ndjocka_access (user_id, role, status) VALUES
 ('11111111-1111-4111-8111-111111111111', 'admin', 'active'),
 ('22222222-2222-4222-8222-222222222222', 'member', 'active'),
 ('33333333-3333-4333-8333-333333333333', 'admin', 'suspended');

INSERT INTO public.ndjocka_members (member_ref, first_name, last_name) VALUES
 ('M001-99', 'Test', 'Alpha'),
 ('M002-99', 'Test', 'Beta'),
 ('M003-99', 'Test', 'Gamma');

ALTER TABLE public.ndjocka_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_access FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_members FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.ndjocka_access FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.ndjocka_members FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT USAGE ON SCHEMA auth TO anon, authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, anon;
GRANT SELECT ON TABLE public.ndjocka_access, public.ndjocka_members TO authenticated;

CREATE POLICY ndjocka_access_own_lookup ON public.ndjocka_access
 FOR SELECT TO authenticated
 USING (user_id = (select auth.uid()));

CREATE POLICY ndjocka_members_admin_read ON public.ndjocka_members
 FOR SELECT TO authenticated
 USING (
  EXISTS (
   SELECT 1 FROM public.ndjocka_access a
   WHERE a.user_id = (select auth.uid())
     AND a.role = 'admin' AND a.status = 'active'
  )
 );

-- The marker is deliberately not in a production migration.
CREATE TABLE public.ndjocka_recette_only_sentinel (
  id integer PRIMARY KEY CHECK (id = 1)
);
INSERT INTO public.ndjocka_recette_only_sentinel VALUES (1);
REVOKE ALL ON public.ndjocka_recette_only_sentinel FROM PUBLIC, anon, authenticated;

COMMIT;
