-- NDJOCKA - ONE shared free Supabase instance, ADDITIVE READ-ONLY RECETTE.
-- This is NOT the historical financial migration (docs/30 remains NO-GO).
-- Does not UPDATE, DELETE, or INSERT into ndjocka_members / ndjocka_access / auth.users.
-- Apply only after CI rehearsal, audit, atomic rollback review, and explicit target check.
BEGIN;
DO $preflight$
BEGIN
 IF to_regclass('public.ndjocka_members') IS NULL OR
    to_regclass('public.ndjocka_access') IS NULL OR
    to_regclass('auth.users') IS NULL THEN
   RAISE EXCEPTION 'REFUSED: expected existing Auth and real directory';
 END IF;
 IF (SELECT count(*) FROM public.ndjocka_members) <> 23 OR
    (SELECT count(*) FROM public.ndjocka_access) <> 8 THEN
   RAISE EXCEPTION 'REFUSED: unexpected existing directory/authorization counts';
 END IF;
 IF EXISTS (SELECT 1 FROM public.ndjocka_members
            WHERE member_ref !~ '^M[0-9]{3}-26$'
               OR source_spreadsheet_id <> '1w9SiLP6gQxAlwq9UrOSFMIqZ0OOCJ03W') THEN
   RAISE EXCEPTION 'REFUSED: source directory fingerprint differs';
 END IF;
 IF to_regclass('public.ndjocka_loans') IS NOT NULL OR
    to_regclass('public.ndjocka_recette_members') IS NOT NULL OR
    EXISTS (SELECT 1 FROM pg_namespace WHERE nspname='ndjocka_staging') THEN
   RAISE EXCEPTION 'REFUSED: schema already exists; no implicit upgrade';
 END IF;
END;
$preflight$;

-- Synthetic members MUST NOT be inserted into the 23-row association directory.
CREATE TABLE public.ndjocka_recette_members (
  member_ref text PRIMARY KEY CHECK (member_ref ~ '^M[0-9]{3}-99$'),
  display_name text NOT NULL CHECK (display_name LIKE 'Test %'),
  source_kind text NOT NULL DEFAULT 'synthetic_recette'
    CHECK (source_kind = 'synthetic_recette'),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Compatible with the read-only LoansRepository columns. ALL rows are fictional.
-- Do not remove the dataset constraint until a separate reviewed financial release.
CREATE TABLE public.ndjocka_loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_ref text NOT NULL UNIQUE CHECK (loan_ref ~ '^TEST-LOAN-[0-9]{3}$'),
  member_ref text NOT NULL REFERENCES public.ndjocka_recette_members(member_ref),
  principal_initial numeric(14,2) NOT NULL CHECK (principal_initial > 0),
  currency_code text NOT NULL DEFAULT 'EUR' CHECK (currency_code = 'EUR'),
  monthly_rate_fraction numeric(12,8)
    CHECK (monthly_rate_fraction >= 0 AND monthly_rate_fraction < 1),
  granted_on date,
  disbursed_on date CHECK (disbursed_on IS NULL),
  due_on date,
  status text NOT NULL CHECK (status = 'approved_not_disbursed'),
  source_status text NOT NULL DEFAULT 'SYNTHETIC_RECETTE'
    CHECK (source_status = 'SYNTHETIC_RECETTE'),
  source_ref text,
  source_kind text NOT NULL DEFAULT 'app' CHECK (source_kind = 'app'),
  dataset_kind text NOT NULL DEFAULT 'synthetic_recette'
    CHECK (dataset_kind = 'synthetic_recette'),
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.ndjocka_loans IS
  'SYNTHETIC TEST LOANS ONLY; NOT REAL FINANCIAL ACTIVITY. READ ONLY VIA RLS. DO NOT IMPORT HISTORICAL HERE.';
COMMENT ON TABLE public.ndjocka_recette_members IS
  'Synthetic identities separate from the 23 real members. Do not copy real PII.';

ALTER TABLE public.ndjocka_recette_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_recette_members FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_loans FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.ndjocka_recette_members FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.ndjocka_loans FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.ndjocka_recette_members TO authenticated;
GRANT SELECT ON public.ndjocka_loans TO authenticated;

CREATE POLICY ndjocka_recette_members_admin_read
ON public.ndjocka_recette_members FOR SELECT TO authenticated
USING (EXISTS (
 SELECT 1 FROM public.ndjocka_access a
 WHERE a.user_id = (SELECT auth.uid())
 AND a.role = 'admin' AND a.status = 'active'
));

CREATE POLICY ndjocka_recette_loans_admin_read
ON public.ndjocka_loans FOR SELECT TO authenticated
USING (EXISTS (
 SELECT 1 FROM public.ndjocka_access a
 WHERE a.user_id = (SELECT auth.uid())
 AND a.role = 'admin' AND a.status = 'active'
));

-- No historical staging is exposed to PostgREST or authenticated clients.
CREATE SCHEMA ndjocka_staging;
REVOKE ALL ON SCHEMA ndjocka_staging FROM PUBLIC, anon, authenticated;

INSERT INTO public.ndjocka_recette_members (member_ref,display_name) VALUES
 ('M001-99','Test Alpha'),
 ('M002-99','Test Beta'),
 ('M003-99','Test Gamma');

INSERT INTO public.ndjocka_loans
 (loan_ref,member_ref,principal_initial,currency_code,monthly_rate_fraction,
  status,source_kind,source_status)
 VALUES
 ('TEST-LOAN-001','M001-99',1000.00,'EUR',0.05000000,
  'approved_not_disbursed','app','SYNTHETIC_RECETTE'),
 ('TEST-LOAN-002','M002-99',500.00,'EUR',NULL,
  'approved_not_disbursed','app','SYNTHETIC_RECETTE');

DO $postflight$
BEGIN
 IF (SELECT count(*) FROM public.ndjocka_members) <> 23
    OR (SELECT count(*) FROM public.ndjocka_access) <> 8
    OR (SELECT count(*) FROM public.ndjocka_recette_members) <> 3
    OR (SELECT count(*) FROM public.ndjocka_loans) <> 2
    OR (SELECT sum(principal_initial) FROM public.ndjocka_loans) <> 1500.00
    OR EXISTS (SELECT 1 FROM public.ndjocka_loans WHERE disbursed_on IS NOT NULL)
 THEN RAISE EXCEPTION 'REFUSED: read-only recette postflight failed'; END IF;
END;
$postflight$;
COMMIT;
