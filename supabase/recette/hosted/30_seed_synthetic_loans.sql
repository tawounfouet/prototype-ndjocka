-- NDJOCKA hosted recette: deterministic synthetic records ONLY.
-- Requires complete hosted bootstrap + loans schema; never real members/loans.
BEGIN;
DO $guard$
BEGIN
 IF to_regclass('public.ndjocka_recette_only_sentinel') IS NULL OR
    NOT EXISTS (SELECT 1 FROM public.ndjocka_recette_only_sentinel
                WHERE id=1 AND environment='hosted_synthetic_only') THEN
   RAISE EXCEPTION 'REFUSED: missing hosted-only synthetic sentinel';
 END IF;
 IF (SELECT count(*) FROM public.ndjocka_members) <> 3 OR
    EXISTS (SELECT 1 FROM public.ndjocka_members
            WHERE member_ref NOT IN ('M001-99','M002-99','M003-99')
               OR source_spreadsheet_id <> 'synthetic-only') THEN
   RAISE EXCEPTION 'REFUSED: members not exclusively synthetic';
 END IF;
 IF EXISTS (SELECT 1 FROM public.ndjocka_loans
            WHERE loan_ref NOT IN ('TEST-LOAN-001','TEST-LOAN-002')
               OR source_kind <> 'app') THEN
   RAISE EXCEPTION 'REFUSED: unexpected loans in hosted synthetic environment';
 END IF;
END;
$guard$;

INSERT INTO public.ndjocka_loans
  (loan_ref, member_ref, principal_initial, currency_code,
   monthly_rate_fraction, status, source_kind, source_status)
VALUES
 ('TEST-LOAN-001','M001-99',1000.00,'EUR',0.05000000,
  'approved_not_disbursed','app','SYNTHETIC_RECETTE'),
 ('TEST-LOAN-002','M002-99',500.00,'EUR',NULL,
  'approved_not_disbursed','app','SYNTHETIC_RECETTE')
ON CONFLICT (loan_ref) DO NOTHING;

DO $verify$
BEGIN
 IF (SELECT count(*) FROM public.ndjocka_loans) <> 2 OR
    (SELECT count(*) FROM public.ndjocka_loans
     WHERE loan_ref IN ('TEST-LOAN-001','TEST-LOAN-002')) <> 2 OR
    (SELECT sum(principal_initial) FROM public.ndjocka_loans) <> 1500.00 OR
    EXISTS (SELECT 1 FROM public.ndjocka_loans WHERE disbursed_on IS NOT NULL)
 THEN
   RAISE EXCEPTION 'Hosted synthetic seed is inconsistent';
 END IF;
END;
$verify$;
COMMIT;
