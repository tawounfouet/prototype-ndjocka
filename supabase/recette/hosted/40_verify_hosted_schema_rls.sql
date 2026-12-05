-- NDJOCKA hosted recette: read-only assertions (synthetic only).
DO $assert$
DECLARE
  tbl text;
  required_count integer;
BEGIN
  IF to_regclass('public.ndjocka_recette_only_sentinel') IS NULL OR
     NOT EXISTS (SELECT 1 FROM public.ndjocka_recette_only_sentinel
                 WHERE environment = 'hosted_synthetic_only' AND id=1)
  THEN RAISE EXCEPTION 'Not a hosted synthetic recette database'; END IF;

  SELECT count(*) INTO required_count
  FROM pg_class t JOIN pg_namespace n ON n.oid=t.relnamespace
  WHERE n.nspname='public' AND t.relkind='r'
    AND t.relname IN (
      'ndjocka_loan_requests','ndjocka_loans',
      'ndjocka_loan_principal_repayments',
      'ndjocka_loan_interest_accruals',
      'ndjocka_loan_interest_receipts','ndjocka_loan_guarantees',
      'ndjocka_loan_events','ndjocka_loan_import_batches',
      'ndjocka_loan_import_issues');
  IF required_count <> 9 THEN RAISE EXCEPTION 'Only % financial tables out of 9', required_count; END IF;

  FOR tbl IN SELECT t.relname FROM pg_class t
    JOIN pg_namespace n ON n.oid=t.relnamespace
    WHERE n.nspname='public' AND t.relkind='r'
      AND (t.relname='ndjocka_loans' OR t.relname LIKE 'ndjocka_loan_%')
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_class t JOIN pg_namespace n ON n.oid=t.relnamespace
                   WHERE n.nspname='public' AND t.relname=tbl
                     AND t.relrowsecurity AND t.relforcerowsecurity)
       OR has_table_privilege('anon',format('public.%I',tbl),'SELECT')
       OR has_table_privilege('authenticated',format('public.%I',tbl),'INSERT')
       OR has_table_privilege('authenticated',format('public.%I',tbl),'UPDATE')
       OR has_table_privilege('authenticated',format('public.%I',tbl),'DELETE')
    THEN RAISE EXCEPTION 'RLS / grant error on %', tbl; END IF;
  END LOOP;
  IF has_schema_privilege('anon','ndjocka_staging','USAGE') OR
     has_schema_privilege('authenticated','ndjocka_staging','USAGE')
  THEN RAISE EXCEPTION 'Private staging schema accessible'; END IF;
  IF (SELECT count(*) FROM public.ndjocka_loans) <> 2 OR
     (SELECT sum(principal_initial) FROM public.ndjocka_loans) <> 1500.00
  THEN RAISE EXCEPTION 'Wrong synthetic loan portfolio'; END IF;
  IF EXISTS (SELECT 1 FROM public.ndjocka_members WHERE member_ref LIKE '%-26')
  THEN RAISE EXCEPTION 'Real member keys found in synthetic project'; END IF;
  IF EXISTS (SELECT 1 FROM public.ndjocka_loan_principal_repayments)
  THEN RAISE EXCEPTION 'Unexpected repayment in synthetic seed'; END IF;
  RAISE NOTICE 'OK: synthetic loan read-only schema and grants';
END;
$assert$;
