-- NDJOCKA 2026 - historic Excel source records for restricted business testing.
-- Financial records are SOURCE OBSERVATIONS, not approved loans, receipts or certified balances.
-- Existing 23 association members / 8 access records / 9 Auth users must remain unchanged.
-- No data from the workbook is committed to this repository.
BEGIN;

DO $pre$
BEGIN
 IF to_regclass('public.ndjocka_members') IS NULL
    OR to_regclass('public.ndjocka_access') IS NULL
    OR to_regclass('public.ndjocka_loans') IS NULL
    OR to_regclass('public.ndjocka_recette_members') IS NULL
    OR to_regclass('public.ndjocka_historical_loans') IS NOT NULL
    OR to_regclass('ndjocka_staging.loan_source_2026') IS NOT NULL
 THEN RAISE EXCEPTION 'REFUSED: expected source schema baseline differs'; END IF;
 IF (SELECT count(*) FROM public.ndjocka_members) <> 23
    OR (SELECT count(*) FROM public.ndjocka_access) <> 8
    OR (SELECT count(*) FROM auth.users) <> 9
    OR (SELECT count(*) FROM public.ndjocka_loans) <> 2
    OR (SELECT count(*) FROM public.ndjocka_recette_members) <> 3
 THEN RAISE EXCEPTION 'REFUSED: unexpected baseline counts'; END IF;
 IF EXISTS (SELECT 1 FROM public.ndjocka_loans
            WHERE dataset_kind <> 'synthetic_recette'
               OR source_status <> 'SYNTHETIC_RECETTE') THEN
   RAISE EXCEPTION 'REFUSED: hosted loan table contains non-fixture data'; END IF;
END; $pre$;

CREATE TABLE public.ndjocka_historical_batches (
 batch_code text PRIMARY KEY CHECK (batch_code ~ '^excel-2026-[a-z0-9]{8}$'),
 source_file_id text NOT NULL,
 source_sha256 text NOT NULL CHECK (source_sha256 ~ '^[0-9a-f]{64}$'),
 source_modified_at timestamptz NOT NULL,
 source_sheet text NOT NULL,
 source_mapping_version text NOT NULL,
 source_as_of_date date,
 expected_loans integer NOT NULL CHECK (expected_loans=43),
 expected_repayments integer NOT NULL CHECK (expected_repayments=39),
 status text NOT NULL DEFAULT 'staged' CHECK
   (status IN ('staged','source_imported_uncertified','rejected')),
 imported_at timestamptz NOT NULL DEFAULT now(),
 observation_note text NOT NULL DEFAULT
  'Données saisies dans Excel. Aucune certification comptable ou validation de pret.'
);

-- The private staging schema was created during the free-project recette setup.
CREATE TABLE ndjocka_staging.loan_source_2026 (
 batch_code text NOT NULL REFERENCES public.ndjocka_historical_batches(batch_code),
 source_row integer NOT NULL CHECK (source_row BETWEEN 8 AND 207),
 loan_ref text NOT NULL CHECK (loan_ref ~ '^P[0-9]{3}-26$'),
 member_ref text NOT NULL CHECK (member_ref ~ '^M[0-9]{3}-26$'),
 source_loan_on date NOT NULL,
 principal_cents bigint NOT NULL CHECK (principal_cents > 0),
 source_repaid_control_cents bigint NOT NULL CHECK (source_repaid_control_cents >= 0),
 source_balance_control_cents bigint NOT NULL CHECK (source_balance_control_cents >= 0),
 source_status text NOT NULL CHECK (source_status IN ('OUVERT','SOLDÉ')),
 source_control text NOT NULL CHECK (source_control='OK'),
 source_due_on date,
 source_purpose text,
 PRIMARY KEY (batch_code,loan_ref),
 UNIQUE (batch_code,source_row)
);

CREATE TABLE ndjocka_staging.repayment_source_2026 (
 batch_code text NOT NULL REFERENCES public.ndjocka_historical_batches(batch_code),
 source_row integer NOT NULL CHECK (source_row BETWEEN 215 AND 514),
 repayment_ref text NOT NULL CHECK (repayment_ref ~ '^R[0-9]{3}-26$'),
 loan_ref text NOT NULL CHECK (loan_ref ~ '^P[0-9]{3}-26$'),
 member_ref text NOT NULL CHECK (member_ref ~ '^M[0-9]{3}-26$'),
 source_paid_on date NOT NULL,
 principal_cents bigint NOT NULL CHECK (principal_cents > 0),
 source_control text NOT NULL CHECK (source_control='OK'),
 PRIMARY KEY(batch_code,repayment_ref),
 UNIQUE (batch_code,source_row),
 FOREIGN KEY (batch_code,loan_ref)
   REFERENCES ndjocka_staging.loan_source_2026(batch_code,loan_ref)
);

-- Store the Excel source without treating it as an approved credit contract.
CREATE TABLE public.ndjocka_historical_loans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 batch_code text NOT NULL REFERENCES public.ndjocka_historical_batches(batch_code),
 loan_ref text NOT NULL UNIQUE CHECK (loan_ref ~ '^P[0-9]{3}-26$'),
 member_ref text NOT NULL REFERENCES public.ndjocka_members(member_ref),
 principal_initial numeric(14,2) NOT NULL CHECK (principal_initial > 0),
 currency_code text NOT NULL DEFAULT 'EUR' CHECK (currency_code='EUR'),
 monthly_rate_fraction numeric(12,8),
 source_loan_on date NOT NULL,
 granted_on date, -- NULL: do not certify legal grant date from a month cell.
 disbursed_on date, -- NULL: no certified disbursement event.
 due_on date, -- NULL: not supplied in 43 source lines.
 status text NOT NULL DEFAULT 'source_only' CHECK (status='source_only'),
 source_status text NOT NULL CHECK (source_status IN ('OUVERT','SOLDÉ')),
 source_ref text NOT NULL,
 source_kind text NOT NULL DEFAULT 'historical' CHECK (source_kind='historical'),
 source_control text NOT NULL DEFAULT 'OK' CHECK (source_control='OK'),
 source_repaid_control_cents bigint NOT NULL CHECK (source_repaid_control_cents >= 0),
 source_balance_control_cents bigint NOT NULL CHECK (source_balance_control_cents >= 0),
 source_row integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT ndjocka_hist_loan_source_ref_matches CHECK (source_ref=loan_ref),
 CONSTRAINT ndjocka_hist_loan_contract_unknown CHECK
  (granted_on IS NULL AND disbursed_on IS NULL AND due_on IS NULL
   AND monthly_rate_fraction IS NULL),
 UNIQUE (loan_ref,member_ref)
);
COMMENT ON TABLE public.ndjocka_historical_loans IS
 'Excel source, restricted admin tests only. Source status and displayed balances are NOT certified.';
CREATE INDEX ndjocka_hist_loan_member_idx ON public.ndjocka_historical_loans(member_ref);
CREATE INDEX ndjocka_hist_loan_created_idx ON public.ndjocka_historical_loans(created_at DESC);

CREATE TABLE public.ndjocka_historical_repayments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 batch_code text NOT NULL REFERENCES public.ndjocka_historical_batches(batch_code),
 repayment_ref text NOT NULL UNIQUE CHECK (repayment_ref ~ '^R[0-9]{3}-26$'),
 loan_ref text NOT NULL,
 member_ref text NOT NULL REFERENCES public.ndjocka_members(member_ref),
 source_paid_on date NOT NULL,
 principal_amount numeric(14,2) NOT NULL CHECK (principal_amount > 0),
 source_control text NOT NULL DEFAULT 'OK' CHECK (source_control='OK'),
 source_kind text NOT NULL DEFAULT 'historical' CHECK (source_kind='historical'),
 source_row integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY (loan_ref,member_ref)
    REFERENCES public.ndjocka_historical_loans(loan_ref,member_ref)
);
COMMENT ON TABLE public.ndjocka_historical_repayments IS
 'Excel principal repayment entries. Not certified bank receipts or income.';
CREATE INDEX ndjocka_hist_repayment_loan_idx ON public.ndjocka_historical_repayments(loan_ref);

CREATE TABLE public.ndjocka_historical_import_issues (
 issue_code text PRIMARY KEY,
 batch_code text NOT NULL REFERENCES public.ndjocka_historical_batches(batch_code),
 loan_ref text NOT NULL REFERENCES public.ndjocka_historical_loans(loan_ref),
 delta_cents integer NOT NULL,
 review_status text NOT NULL DEFAULT 'PENDING' CHECK (review_status='PENDING'),
 source_note text NOT NULL
);

-- No direct Data API access to private staging, or metadata which could be sensitive.
REVOKE ALL ON SCHEMA ndjocka_staging FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA ndjocka_staging FROM PUBLIC,anon,authenticated;
ALTER TABLE ndjocka_staging.loan_source_2026 ENABLE ROW LEVEL SECURITY;
ALTER TABLE ndjocka_staging.loan_source_2026 FORCE ROW LEVEL SECURITY;
ALTER TABLE ndjocka_staging.repayment_source_2026 ENABLE ROW LEVEL SECURITY;
ALTER TABLE ndjocka_staging.repayment_source_2026 FORCE ROW LEVEL SECURITY;

ALTER TABLE public.ndjocka_historical_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_historical_batches FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_historical_loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_historical_loans FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_historical_repayments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_historical_repayments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_historical_import_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_historical_import_issues FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.ndjocka_historical_batches FROM PUBLIC,anon,authenticated;
REVOKE ALL ON public.ndjocka_historical_loans FROM PUBLIC,anon,authenticated;
REVOKE ALL ON public.ndjocka_historical_repayments FROM PUBLIC,anon,authenticated;
REVOKE ALL ON public.ndjocka_historical_import_issues FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.ndjocka_historical_loans TO authenticated;
GRANT SELECT ON public.ndjocka_historical_repayments TO authenticated;
GRANT SELECT ON public.ndjocka_historical_import_issues TO authenticated;

CREATE POLICY ndjocka_historical_loans_admin_read
 ON public.ndjocka_historical_loans FOR SELECT TO authenticated
 USING (EXISTS (SELECT 1 FROM public.ndjocka_access a
    WHERE a.user_id=(SELECT auth.uid()) AND a.role='admin' AND a.status='active'));
CREATE POLICY ndjocka_historical_repayments_admin_read
 ON public.ndjocka_historical_repayments FOR SELECT TO authenticated
 USING (EXISTS (SELECT 1 FROM public.ndjocka_access a
    WHERE a.user_id=(SELECT auth.uid()) AND a.role='admin' AND a.status='active'));
CREATE POLICY ndjocka_historical_issues_admin_read
 ON public.ndjocka_historical_import_issues FOR SELECT TO authenticated
 USING (EXISTS (SELECT 1 FROM public.ndjocka_access a
    WHERE a.user_id=(SELECT auth.uid()) AND a.role='admin' AND a.status='active'));
COMMIT;
