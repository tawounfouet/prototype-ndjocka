-- CI-ONLY fake Supabase Auth primitives for a disposable PostgreSQL container.
-- Never apply to any hosted database.
BEGIN;
DO $pre$
BEGIN
 IF current_database() <> 'ndjocka_hosted_recette_ci' THEN
   RAISE EXCEPTION 'REFUSED: CI fake Auth only in ndjocka_hosted_recette_ci';
 END IF;
END; $pre$;
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid
LANGUAGE sql STABLE
AS $uid$
 SELECT nullif(current_setting('request.jwt.claim.sub', true),'')::uuid;
$uid$;
REVOKE ALL ON SCHEMA auth FROM PUBLIC;
GRANT USAGE ON SCHEMA auth TO anon, authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
COMMIT;
