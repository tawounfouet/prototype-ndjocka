-- NDJOCKA - sandbox schema/RLS assertions. Synthetic data only.
-- Execute with psql -v ON_ERROR_STOP=1 against ndjocka_loans_recette.
\set ON_ERROR_STOP on

DO $preflight$
DECLARE
  target text;
  table_count integer;
  staging_count integer;
BEGIN
  IF current_database() <> 'ndjocka_loans_recette' OR
     to_regclass('public.ndjocka_recette_only_sentinel') IS NULL THEN
    RAISE EXCEPTION 'REFUSED: wrong database for NDJOCKA recette';
  END IF;

  SELECT count(*) INTO table_count FROM pg_class t
   JOIN pg_namespace n ON n.oid = t.relnamespace
   WHERE n.nspname = 'public' AND t.relkind = 'r'
     AND t.relname IN (
       'ndjocka_loan_requests',
       'ndjocka_loans',
       'ndjocka_loan_principal_repayments',
       'ndjocka_loan_interest_accruals',
       'ndjocka_loan_interest_receipts',
       'ndjocka_loan_guarantees',
       'ndjocka_loan_events',
       'ndjocka_loan_import_batches',
       'ndjocka_loan_import_issues'
     );
  IF table_count <> 9 THEN RAISE EXCEPTION 'Expected 9 financial tables, got %', table_count; END IF;
  SELECT count(*) INTO staging_count FROM pg_class t
   JOIN pg_namespace n ON n.oid = t.relnamespace
   WHERE n.nspname = 'ndjocka_staging' AND t.relkind = 'r';
  IF staging_count <> 2 THEN RAISE EXCEPTION 'Expected 2 private staging tables, got %', staging_count; END IF;

  FOR target IN
    SELECT t.relname
    FROM pg_class t JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public' AND t.relkind = 'r'
      AND (t.relname = 'ndjocka_loans' OR t.relname LIKE 'ndjocka_loan_%')
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_class t JOIN pg_namespace n ON n.oid=t.relnamespace
      WHERE n.nspname='public' AND t.relname = target
        AND t.relrowsecurity AND t.relforcerowsecurity
    ) THEN
      RAISE EXCEPTION 'RLS missing or not forced: %', target;
    END IF;
    IF has_table_privilege('authenticated', format('public.%I',target), 'INSERT')
       OR has_table_privilege('authenticated', format('public.%I',target), 'UPDATE')
       OR has_table_privilege('authenticated', format('public.%I',target), 'DELETE')
       OR has_table_privilege('anon', format('public.%I',target), 'SELECT')
    THEN
      RAISE EXCEPTION 'Browser financial privileges are too broad: %',target;
    END IF;
  END LOOP;
  IF has_schema_privilege('anon','ndjocka_staging','USAGE')
     OR has_schema_privilege('authenticated','ndjocka_staging','USAGE')
  THEN
    RAISE EXCEPTION 'Private staging schema accessible by browser roles';
  END IF;

  IF (SELECT count(*) FROM public.ndjocka_loans) <> 0 THEN
    RAISE EXCEPTION 'Financial tables must start empty';
  END IF;
  RAISE NOTICE 'OK: 9 financial tables, 2 private staging, forced RLS, browser writes denied';
END;
$preflight$;

-- Insert 2 fictional loans as postgres ONLY in the disposable test container.
INSERT INTO public.ndjocka_loans
  (loan_ref, member_ref, principal_initial, currency_code,
   monthly_rate_fraction, granted_on, disbursed_on, status,
   source_kind, created_by)
VALUES
 ('TEST-LOAN-001','M001-99',1000.00,'EUR',0.05000000,'2026-01-01','2026-01-01','active','app',
  '11111111-1111-4111-8111-111111111111'),
 ('TEST-LOAN-002','M002-99',500.00,'EUR',0.05000000,'2026-01-02','2026-01-02','active','app',
  '11111111-1111-4111-8111-111111111111');

INSERT INTO public.ndjocka_loan_principal_repayments
 (loan_id, principal_amount, paid_on, source_kind, idempotency_key, recorded_by)
SELECT id, 400.00, '2026-01-15', 'app', 'RECETTE-REPAY-001',
       '11111111-1111-4111-8111-111111111111'
FROM public.ndjocka_loans WHERE loan_ref = 'TEST-LOAN-001';

INSERT INTO public.ndjocka_loan_interest_accruals
 (loan_id,month_key,principal_after_repayments,
  rate_snapshot_fraction, interest_amount, rule_version)
SELECT id,'2026-01-01',600.00,0.05000000,30.00,'excel-reference-draft'
FROM public.ndjocka_loans WHERE loan_ref = 'TEST-LOAN-001';

INSERT INTO public.ndjocka_loan_interest_receipts
 (loan_id,received_on,amount,idempotency_key,recorded_by)
SELECT id,'2026-01-20',10.00,'RECETTE-INTEREST-001',
       '11111111-1111-4111-8111-111111111111'
FROM public.ndjocka_loans WHERE loan_ref = 'TEST-LOAN-001';

DO $finance$
BEGIN
 IF (SELECT sum(principal_amount) FROM public.ndjocka_loan_principal_repayments) <> 400.00
  OR (SELECT sum(interest_amount) FROM public.ndjocka_loan_interest_accruals) <> 30.00
  OR (SELECT sum(amount) FROM public.ndjocka_loan_interest_receipts) <> 10.00 THEN
   RAISE EXCEPTION 'Principal, accrued interest and received interest are mixed';
 END IF;
 RAISE NOTICE 'OK: principal 400, calculated interest 30, received interest 10 are distinct';
END;
$finance$;

INSERT INTO public.ndjocka_loan_events
 (loan_id, event_type, actor_user_id, payload_safe)
SELECT id,'RECETTE_TEST','11111111-1111-4111-8111-111111111111',
 '{"synthetic":true}'::jsonb
FROM public.ndjocka_loans WHERE loan_ref='TEST-LOAN-001';

DO $immutability$
DECLARE
  protected boolean := false;
BEGIN
 BEGIN
   UPDATE public.ndjocka_loan_events SET event_type = 'MUTATED'
   WHERE event_type = 'RECETTE_TEST';
 EXCEPTION WHEN check_violation THEN
   protected := true;
 END;
 IF NOT protected THEN
   RAISE EXCEPTION 'Append-only event log accepted an UPDATE';
 END IF;
 RAISE NOTICE 'OK: append-only audit events resist mutation';
END;
$immutability$;

-- JWT role simulations. This does not replace a real Supabase Auth/API test.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
DO $admin$
BEGIN
 IF (SELECT count(*) FROM public.ndjocka_members) <> 3
 OR (SELECT count(*) FROM public.ndjocka_loans) <> 2
 OR (SELECT count(*) FROM public.ndjocka_loan_principal_repayments) <> 1
 THEN
   RAISE EXCEPTION 'Active admin should read synthetic directory and loans';
 END IF;
 RAISE NOTICE 'OK: authenticated active admin can read synthetic loans';
END;
$admin$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);
DO $member$
BEGIN
 IF (SELECT count(*) FROM public.ndjocka_members) <> 0
 OR (SELECT count(*) FROM public.ndjocka_loans) <> 0
 OR (SELECT count(*) FROM public.ndjocka_loan_principal_repayments) <> 0 THEN
    RAISE EXCEPTION 'Member must not read the full directory or loans';
 END IF;
 RAISE NOTICE 'OK: active member cannot read admin directory or loans';
END;
$member$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','33333333-3333-4333-8333-333333333333',false);
DO $suspended$
BEGIN
 IF (SELECT count(*) FROM public.ndjocka_members) <> 0
 OR (SELECT count(*) FROM public.ndjocka_loans) <> 0 THEN
    RAISE EXCEPTION 'Suspended admin must be blocked by RLS';
 END IF;
 RAISE NOTICE 'OK: suspended admin cannot read loans';
END;
$suspended$;
RESET ROLE;

SELECT 'NDJOCKA LOCAL RECETTE TEST PASS' AS result;
