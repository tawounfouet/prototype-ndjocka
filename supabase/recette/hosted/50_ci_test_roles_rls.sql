-- CI-ONLY: validate synthetic Supabase role and RLS separation.
BEGIN;
DO $guard$
BEGIN
 IF current_database() <> 'ndjocka_hosted_recette_ci' OR
    to_regclass('public.ndjocka_recette_only_sentinel') IS NULL THEN
   RAISE EXCEPTION 'REFUSED: hosted RLS CI only';
 END IF;
END;
$guard$;
INSERT INTO auth.users(id) VALUES
 ('11111111-1111-4111-8111-111111111111'),
 ('22222222-2222-4222-8222-222222222222'),
 ('33333333-3333-4333-8333-333333333333');
INSERT INTO public.ndjocka_access (user_id,role,status) VALUES
 ('11111111-1111-4111-8111-111111111111','admin','active'),
 ('22222222-2222-4222-8222-222222222222','member','active'),
 ('33333333-3333-4333-8333-333333333333','admin','suspended');
COMMIT;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
DO $admin$
BEGIN
 IF (SELECT count(*) FROM public.ndjocka_loans) <> 2 OR
    (SELECT count(*) FROM public.ndjocka_members) <> 3 THEN
   RAISE EXCEPTION 'Active admin failed to read synthetic portfolio';
 END IF;
END; $admin$;
ROLLBACK;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
DO $member$
BEGIN
 IF (SELECT count(*) FROM public.ndjocka_loans) <> 0 OR
    (SELECT count(*) FROM public.ndjocka_members) <> 0 THEN
   RAISE EXCEPTION 'Member can see admin portfolio';
 END IF;
END; $member$;
ROLLBACK;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','33333333-3333-4333-8333-333333333333',true);
DO $suspended$
BEGIN
 IF (SELECT count(*) FROM public.ndjocka_loans) <> 0 OR
    (SELECT count(*) FROM public.ndjocka_members) <> 0 THEN
   RAISE EXCEPTION 'Suspended admin can see portfolio';
 END IF;
END; $suspended$;
ROLLBACK;
