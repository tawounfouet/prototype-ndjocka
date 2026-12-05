-- Purely synthetic CI facsimile, never the real workbook.
BEGIN;
DO $guard$
BEGIN
 IF current_database()<>'ndjocka_shared_recette_ci' OR
    (SELECT count(*) FROM public.ndjocka_members)<>23 OR
    (SELECT count(*) FROM public.ndjocka_access)<>8 THEN
   RAISE EXCEPTION 'REFUSED: historical CI fixture only'; END IF;
END; $guard$;
INSERT INTO public.ndjocka_historical_batches
 (batch_code,source_file_id,source_sha256,source_modified_at,source_sheet,
  source_mapping_version,expected_loans,expected_repayments,status)
VALUES ('excel-2026-ffffffff','ci-synthetic',repeat('f',64),
 '2026-11-26T00:00:00+00','CI example','ci-v1',43,39,'staged');

INSERT INTO ndjocka_staging.loan_source_2026
 (batch_code,source_row,loan_ref,member_ref,source_loan_on,principal_cents,
  source_repaid_control_cents,source_balance_control_cents,source_status,source_control)
VALUES ('excel-2026-ffffffff',8,'P001-26','M001-26','2026-01-01',5250,5263,0,'SOLDÉ','OK');

INSERT INTO ndjocka_staging.repayment_source_2026
 (batch_code,source_row,repayment_ref,loan_ref,member_ref,source_paid_on,principal_cents,source_control)
VALUES ('excel-2026-ffffffff',215,'R001-26','P001-26','M001-26','2026-03-01',5263,'OK');

INSERT INTO public.ndjocka_historical_loans
 (batch_code,loan_ref,member_ref,principal_initial,source_loan_on,source_status,source_ref,
  source_repaid_control_cents,source_balance_control_cents,source_row)
VALUES ('excel-2026-ffffffff','P001-26','M001-26',52.50,'2026-01-01','SOLDÉ','P001-26',5263,0,8);

INSERT INTO public.ndjocka_historical_repayments
 (batch_code,repayment_ref,loan_ref,member_ref,source_paid_on,principal_amount,source_row)
VALUES ('excel-2026-ffffffff','R001-26','P001-26','M001-26','2026-03-01',52.63,215);
COMMIT;

DO $check$
DECLARE tab text;
BEGIN
 FOR tab IN SELECT unnest(ARRAY['ndjocka_historical_loans','ndjocka_historical_repayments',
                                'ndjocka_historical_import_issues']) LOOP
   IF NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON c.relnamespace=n.oid
     WHERE n.nspname='public' AND c.relname=tab AND c.relrowsecurity AND c.relforcerowsecurity)
   THEN RAISE EXCEPTION 'RLS missing for %',tab; END IF;
   IF has_table_privilege('anon',format('public.%I',tab),'SELECT')
      OR has_table_privilege('authenticated',format('public.%I',tab),'INSERT')
      OR has_table_privilege('authenticated',format('public.%I',tab),'UPDATE')
      OR has_table_privilege('authenticated',format('public.%I',tab),'DELETE') THEN
       RAISE EXCEPTION 'Too broad Data API permissions for %',tab;
   END IF;
 END LOOP;
 IF has_schema_privilege('authenticated','ndjocka_staging','USAGE') THEN
  RAISE EXCEPTION 'Staging leaked to frontend'; END IF;
 IF (SELECT count(*) FROM public.ndjocka_members)<>23
  OR (SELECT count(*) FROM public.ndjocka_historical_loans)<>1
  OR (SELECT count(*) FROM public.ndjocka_historical_repayments)<>1 THEN
   RAISE EXCEPTION 'Historical mock counts incorrect'; END IF;
END; $check$;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
DO $admin$ BEGIN
 IF (SELECT count(*) FROM public.ndjocka_historical_loans)<>1 OR
    (SELECT count(*) FROM public.ndjocka_historical_repayments)<>1 THEN
  RAISE EXCEPTION 'Authorized admin cannot read historical data'; END IF;
END; $admin$;
ROLLBACK;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
DO $member$ BEGIN
 IF EXISTS (SELECT 1 FROM public.ndjocka_historical_loans) OR
    EXISTS (SELECT 1 FROM public.ndjocka_historical_repayments) THEN
   RAISE EXCEPTION 'Member can see historical financial data'; END IF;
END; $member$;
ROLLBACK;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','33333333-3333-4333-8333-333333333333',true);
DO $suspended$ BEGIN
 IF EXISTS (SELECT 1 FROM public.ndjocka_historical_loans) OR
    EXISTS (SELECT 1 FROM public.ndjocka_historical_repayments) THEN
   RAISE EXCEPTION 'Suspended account can see historical financial data'; END IF;
END; $suspended$;
ROLLBACK;
