-- CI-only: active admin reads synthetic fixtures; member and suspended see nothing.
BEGIN;
INSERT INTO auth.users(id) VALUES
 ('11111111-1111-4111-8111-111111111111'),
 ('22222222-2222-4222-8222-222222222222'),
 ('33333333-3333-4333-8333-333333333333')
ON CONFLICT DO NOTHING;
-- Existing eight access rows include these three identities in the CI dataset.
COMMIT;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
DO $t$ BEGIN
 IF (SELECT count(*) FROM public.ndjocka_loans)<>2 OR
    (SELECT count(*) FROM public.ndjocka_recette_members)<>3
 THEN RAISE EXCEPTION 'Active admin RLS failed'; END IF;
END; $t$;
ROLLBACK;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
DO $t$ BEGIN
 IF EXISTS (SELECT 1 FROM public.ndjocka_loans)
    OR EXISTS (SELECT 1 FROM public.ndjocka_recette_members)
 THEN RAISE EXCEPTION 'Member can see synthetic portfolio'; END IF;
END; $t$;
ROLLBACK;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','33333333-3333-4333-8333-333333333333',true);
DO $t$ BEGIN
 IF EXISTS (SELECT 1 FROM public.ndjocka_loans)
    OR EXISTS (SELECT 1 FROM public.ndjocka_recette_members)
 THEN RAISE EXCEPTION 'Suspended account can see synthetic portfolio'; END IF;
END; $t$;
ROLLBACK;
