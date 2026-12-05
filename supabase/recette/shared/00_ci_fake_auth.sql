-- Disposable CI PostgreSQL ONLY. Not for hosted Supabase.
BEGIN;
DO $g$ BEGIN IF current_database() <> 'ndjocka_shared_recette_ci'
 THEN RAISE EXCEPTION 'REFUSED CI only'; END IF; END; $g$;
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
 AS $uid$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid; $uid$;
REVOKE ALL ON SCHEMA auth FROM PUBLIC;
GRANT USAGE ON SCHEMA auth TO authenticated, anon;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, anon;
GRANT USAGE ON SCHEMA public TO authenticated, anon;
COMMIT;
