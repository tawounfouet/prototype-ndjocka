-- HOSTED SYNTHETIC ISOLATED TEST ONLY; design copied from docs/30.
-- NEVER run on the Supabase project that contains the 23 real members.
-- Keep docs/30 DRAFT and guarded; do not install this via normal production migrations.
-- Requires sentinel from 10_bootstrap_synthetic_only.sql and test member refs only.
-- ============================================================================
-- 30_NDJOCKA_LOANS_SUPABASE_SCHEMA_AND_RLS.sql
-- NDJOCKA | Loans domain, secure PostgreSQL/Supabase schema (DRAFT)
-- Version: 0.1.0 | 2026-12-04
-- Status: DRAFT / DESIGN ONLY / NO-GO for real financial writes.
--
-- Reference docs:
--   docs/28_NDJOCKA_LOANS_DOMAIN_MODEL_BACKEND_AND_HISTORICAL_IMPORT.md
--   docs/29_NDJOCKA_LOANS_BUSINESS_RULES_AND_DECISION_REGISTER.md
-- Blocking business decisions: LOAN-DEC-01 through LOAN-DEC-16 (PENDING).
--
-- IMPORTANT:
--   This is a SPECIFICATION FILE, NOT an applied Supabase migration.
--   DO NOT run on ndjocka-supabase, which already holds 23 real members.
--   An intentional exception on the next lines prevents accidental execution.
--   To activate in a separate, authorized TEST environment, first:
--     1) validate financial/authorization rules with the association;
--     2) review migrations, backup and rollback, RLS and permissions;
--     3) use "supabase migration new <approved_name>" and transfer reviewed DDL;
--     4) remove the activation guard ONLY from the reviewed TEST migration.
--   No client-side INSERT/UPDATE/DELETE grants are provided by this schema.
-- ============================================================================

BEGIN;

-- The production/specification SQL guard remains in docs/30 unchanged.
DO $ndjocka_activation_guard$
BEGIN
  IF to_regclass('public.ndjocka_recette_only_sentinel') IS NULL THEN
    RAISE EXCEPTION 'REFUSED: missing hosted synthetic sentinel';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.ndjocka_recette_only_sentinel
    WHERE id=1 AND environment='hosted_synthetic_only'
  ) THEN
    RAISE EXCEPTION 'REFUSED: invalid hosted sentinel';
  END IF;
  IF (SELECT count(*) FROM public.ndjocka_members) <> 3 OR
     EXISTS (
       SELECT 1 FROM public.ndjocka_members
       WHERE member_ref NOT IN ('M001-99','M002-99','M003-99')
         OR source_spreadsheet_id <> 'synthetic-only'
     ) THEN
    RAISE EXCEPTION 'REFUSED: non-synthetic member rows present';
  END IF;
END;
$ndjocka_activation_guard$;

-- ============================================================================
-- 01. PREREQUISITES AND NAMING
-- ============================================================================
-- Required existing tables:
--   public.ndjocka_members(member_ref text primary key)
--   public.ndjocka_access(user_id uuid, role text, status text)
--   auth.users(id uuid primary key)
--
-- Monetary figures are proposed as numeric(14,2), NEVER floating point.
-- monthly_rate_fraction is a FRACTION (0.05000000 represents 5%).
-- Currency, rounding, effect dates, duration and guarantee rules are PENDING;
-- therefore no 5% rate, 6-month limit, 12-month duration or 1x/12x cap is
-- automatically enforced or defaulted by this schema.
-- None of the following tables is populated by this DDL.

-- ============================================================================
-- 02. HISTORICAL IMPORT BATCHES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ndjocka_loan_import_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_document_ref text NOT NULL,
  source_sheet text NOT NULL,
  source_sha256 text NOT NULL
    CHECK (source_sha256 ~ '^[0-9a-fA-F]{64}$'),
  mapping_version text NOT NULL,
  source_as_of_date date,
  expected_loans_count integer CHECK (expected_loans_count >= 0),
  expected_repayments_count integer CHECK (expected_repayments_count >= 0),
  status text NOT NULL DEFAULT 'prepared'
    CHECK (status IN
      ('prepared', 'dry_run', 'review_requested', 'approved',
       'rejected', 'published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  prepared_by uuid REFERENCES auth.users(id),
  approved_at timestamptz,
  approved_by uuid REFERENCES auth.users(id),
  imported_at timestamptz,
  notes_redacted text,
  UNIQUE (source_sha256, source_sheet, mapping_version),
  CONSTRAINT ndjocka_import_approval_requirements CHECK (
    status NOT IN ('approved', 'published')
    OR (approved_at IS NOT NULL AND approved_by IS NOT NULL)
  ),
  CONSTRAINT ndjocka_import_published_requirements CHECK (
    status <> 'published'
    OR (source_as_of_date IS NOT NULL AND imported_at IS NOT NULL)
  )
);
COMMENT ON TABLE public.ndjocka_loan_import_batches IS
  'Loan source provenance and gate state. Approval must be evidence-backed; not granted by DDL.';

-- ============================================================================
-- 03. LOAN REQUESTS: A REQUEST IS NOT A DISBURSEMENT
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ndjocka_loan_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_ref text NOT NULL REFERENCES public.ndjocka_members(member_ref)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  requested_principal numeric(14,2) NOT NULL CHECK (requested_principal > 0),
  currency_code text NOT NULL CHECK (currency_code ~ '^[A-Z]{3}$'),
  purpose text,
  requested_on date,
  proposed_due_on date,
  proposed_rate_fraction numeric(12,8)
    CHECK (proposed_rate_fraction >= 0),
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN
      ('draft', 'submitted', 'under_review', 'approved',
       'rejected', 'cancelled')),
  requested_by uuid NOT NULL REFERENCES auth.users(id),
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz,
  rule_version text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, member_ref)
);
COMMENT ON TABLE public.ndjocka_loan_requests IS
  'A request/draft is not automatically approved, granted, or disbursed.';

-- ============================================================================
-- 04. LOANS: MEMBER FK AND AUDITABLE SOURCE REFERENCES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ndjocka_loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_ref text UNIQUE,
  member_ref text NOT NULL REFERENCES public.ndjocka_members(member_ref)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  request_id uuid,
  principal_initial numeric(14,2) NOT NULL
    CHECK (principal_initial > 0),
  currency_code text NOT NULL CHECK (currency_code ~ '^[A-Z]{3}$'),
  monthly_rate_fraction numeric(12,8)
    CHECK (monthly_rate_fraction >= 0),
  granted_on date,
  disbursed_on date,
  due_on date,
  purpose text,
  status text NOT NULL
    CHECK (status IN
      ('approved_not_disbursed', 'active', 'settled', 'overdue',
       'disputed', 'cancelled_before_disbursement')),
  source_kind text NOT NULL CHECK (source_kind IN ('historical', 'app')),
  source_ref text,
  source_status text,
  import_batch_id uuid REFERENCES public.ndjocka_loan_import_batches(id),
  rule_version text,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ndjocka_loan_request_member_fk
    FOREIGN KEY (request_id, member_ref)
    REFERENCES public.ndjocka_loan_requests(id, member_ref)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT ndjocka_historical_loan_source_required CHECK (
    source_kind <> 'historical'
    OR (source_ref IS NOT NULL AND import_batch_id IS NOT NULL)
  )
);
CREATE UNIQUE INDEX IF NOT EXISTS ndjocka_loans_source_ref_uq
  ON public.ndjocka_loans (source_ref) WHERE source_ref IS NOT NULL;
CREATE INDEX IF NOT EXISTS ndjocka_loans_member_status_idx
  ON public.ndjocka_loans (member_ref, status);
CREATE INDEX IF NOT EXISTS ndjocka_loans_disbursed_idx
  ON public.ndjocka_loans (disbursed_on);
COMMENT ON TABLE public.ndjocka_loans IS
  'Loan identity links to the member_ref, not to an inferred auth.users identity. Statuses are proposed.';

-- ============================================================================
-- 05. CAPITAL REPAYMENTS: DISTINCT FROM INTEREST AND PENALTIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ndjocka_loan_principal_repayments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id uuid NOT NULL REFERENCES public.ndjocka_loans(id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  principal_amount numeric(14,2) NOT NULL CHECK (principal_amount > 0),
  paid_on date NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  recorded_by uuid REFERENCES auth.users(id),
  source_kind text NOT NULL CHECK (source_kind IN ('historical', 'app')),
  source_ref text,
  import_batch_id uuid REFERENCES public.ndjocka_loan_import_batches(id),
  idempotency_key text UNIQUE,
  supporting_evidence_ref text,
  CONSTRAINT ndjocka_repayment_source_required CHECK (
    (source_kind = 'historical'
     AND source_ref IS NOT NULL AND import_batch_id IS NOT NULL)
    OR
    (source_kind = 'app'
     AND idempotency_key IS NOT NULL AND recorded_by IS NOT NULL)
  )
);
CREATE UNIQUE INDEX IF NOT EXISTS ndjocka_repayments_source_ref_uq
  ON public.ndjocka_loan_principal_repayments (source_ref)
  WHERE source_ref IS NOT NULL;
CREATE INDEX IF NOT EXISTS ndjocka_repayments_loan_date_idx
  ON public.ndjocka_loan_principal_repayments (loan_id, paid_on);
COMMENT ON TABLE public.ndjocka_loan_principal_repayments IS
  'Principal ONLY. An atomic, authorized command must reject overpayment and concurrency races. Historical P002-26 0.13 EUR anomaly remains pending.';

-- ============================================================================
-- 06. MONTHLY INTEREST ACCRUAL: NOT AN INTEREST RECEIPT
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ndjocka_loan_interest_accruals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id uuid NOT NULL REFERENCES public.ndjocka_loans(id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  month_key date NOT NULL CHECK (EXTRACT(DAY FROM month_key) = 1),
  principal_after_repayments numeric(14,2) NOT NULL
    CHECK (principal_after_repayments >= 0),
  rate_snapshot_fraction numeric(12,8) NOT NULL
    CHECK (rate_snapshot_fraction >= 0),
  interest_amount numeric(14,2) NOT NULL
    CHECK (interest_amount >= 0),
  rule_version text NOT NULL,
  calculation_status text NOT NULL DEFAULT 'provisional'
    CHECK (calculation_status IN ('provisional', 'validated', 'superseded')),
  computed_at timestamptz NOT NULL DEFAULT now(),
  computed_by uuid REFERENCES auth.users(id),
  UNIQUE (loan_id, month_key, rule_version)
);
CREATE UNIQUE INDEX IF NOT EXISTS ndjocka_interest_validated_per_month_uq
  ON public.ndjocka_loan_interest_accruals (loan_id, month_key)
  WHERE calculation_status = 'validated';
COMMENT ON TABLE public.ndjocka_loan_interest_accruals IS
  'Calculated interests, not cash received. Calculation date and rounding are LOAN-DEC PENDING.';

-- ============================================================================
-- 07. ACTUAL INTEREST RECEIPTS: CASH EVENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ndjocka_loan_interest_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id uuid NOT NULL REFERENCES public.ndjocka_loans(id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  received_on date NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  payment_ref text,
  supporting_evidence_ref text,
  idempotency_key text NOT NULL UNIQUE,
  recorded_by uuid NOT NULL REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS ndjocka_interest_receipts_loan_date_idx
  ON public.ndjocka_loan_interest_receipts (loan_id, received_on);
COMMENT ON TABLE public.ndjocka_loan_interest_receipts IS
  'Confirmed money received, distinct from monthly calculated interest.';

-- ============================================================================
-- 08. GUARANTEES: NO UNAPPROVED AUTOMATIC CAP ALGORITHM
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ndjocka_loan_guarantees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id uuid NOT NULL REFERENCES public.ndjocka_loans(id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  guarantor_member_ref text NOT NULL
    REFERENCES public.ndjocka_members(member_ref)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  guaranteed_amount numeric(14,2) NOT NULL CHECK (guaranteed_amount > 0),
  currency_code text NOT NULL CHECK (currency_code ~ '^[A-Z]{3}$'),
  status text NOT NULL DEFAULT 'proposed'
    CHECK (status IN ('proposed', 'approved', 'released', 'rejected')),
  approved_by uuid REFERENCES auth.users(id),
  approved_at timestamptz,
  released_at timestamptz,
  rule_version text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ndjocka_guarantee_approval_required CHECK (
    status <> 'approved'
    OR (approved_by IS NOT NULL AND approved_at IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS ndjocka_guarantees_guarantor_status_idx
  ON public.ndjocka_loan_guarantees (guarantor_member_ref, status);
COMMENT ON TABLE public.ndjocka_loan_guarantees IS
  'Proposed guarantee commitments. 1x/12x and cumulative capacity require business approval.';

-- ============================================================================
-- 09. APPEND-ONLY LOAN EVENTS: AUDITABILITY
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ndjocka_loan_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id uuid REFERENCES public.ndjocka_loans(id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  request_id uuid REFERENCES public.ndjocka_loan_requests(id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  event_type text NOT NULL,
  actor_user_id uuid REFERENCES auth.users(id),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  reason text,
  payload_safe jsonb NOT NULL DEFAULT '{}'::jsonb,
  idempotency_key text UNIQUE,
  CONSTRAINT ndjocka_event_subject_required CHECK (
    loan_id IS NOT NULL OR request_id IS NOT NULL
  )
);
CREATE INDEX IF NOT EXISTS ndjocka_events_loan_time_idx
  ON public.ndjocka_loan_events (loan_id, occurred_at);
COMMENT ON TABLE public.ndjocka_loan_events IS
  'Append-only audit, redacted metadata only. Never store document secrets or credentials.';

-- ============================================================================
-- 10. HISTORICAL IMPORT ISSUES: REDACTED VIEW OF ANOMALIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ndjocka_loan_import_issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL
    REFERENCES public.ndjocka_loan_import_batches(id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  source_ref text,
  issue_code text NOT NULL,
  redacted_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'under_review', 'resolved', 'accepted_with_reservation')),
  decision_ref text,
  resolved_by uuid REFERENCES auth.users(id),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ndjocka_import_resolution_proof CHECK (
    status NOT IN ('resolved', 'accepted_with_reservation')
    OR (decision_ref IS NOT NULL AND resolved_by IS NOT NULL AND resolved_at IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS ndjocka_import_issues_batch_idx
  ON public.ndjocka_loan_import_issues (batch_id, status);
COMMENT ON TABLE public.ndjocka_loan_import_issues IS
  'Redacted import discrepancy registry. HIST-001: P002-26 overpayment by 0.13 EUR, decision pending.';

-- ============================================================================
-- 11. PRIVATE STAGING: NEVER EXPOSED TO POSTGREST/DATA API
-- ============================================================================
CREATE SCHEMA IF NOT EXISTS ndjocka_staging;
REVOKE ALL ON SCHEMA ndjocka_staging FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS ndjocka_staging.loan_source_rows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL
    REFERENCES public.ndjocka_loan_import_batches(id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  source_row integer NOT NULL CHECK (source_row > 0),
  source_ref text NOT NULL,
  member_ref_raw text,
  raw_values jsonb NOT NULL,
  loaded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (batch_id, source_row),
  UNIQUE (batch_id, source_ref)
);
CREATE TABLE IF NOT EXISTS ndjocka_staging.repayment_source_rows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL
    REFERENCES public.ndjocka_loan_import_batches(id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  source_row integer NOT NULL CHECK (source_row > 0),
  source_ref text NOT NULL,
  source_loan_ref text,
  raw_values jsonb NOT NULL,
  loaded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (batch_id, source_row),
  UNIQUE (batch_id, source_ref)
);
ALTER TABLE ndjocka_staging.loan_source_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE ndjocka_staging.loan_source_rows FORCE ROW LEVEL SECURITY;
ALTER TABLE ndjocka_staging.repayment_source_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE ndjocka_staging.repayment_source_rows FORCE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA ndjocka_staging
  FROM PUBLIC, anon, authenticated;
COMMENT ON SCHEMA ndjocka_staging IS
  'Private staging, intentionally NOT exposed to Data API; can contain unredacted source values.';

-- ============================================================================
-- 12. IMMUTABILITY OF EVENT LOG
-- ============================================================================
CREATE SCHEMA IF NOT EXISTS ndjocka_internal;
REVOKE ALL ON SCHEMA ndjocka_internal FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION ndjocka_internal.reject_loan_event_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $ndjocka_event_fn$
BEGIN
  RAISE EXCEPTION 'ndjocka_loan_events is append-only; record a compensating event'
    USING ERRCODE = 'check_violation';
END;
$ndjocka_event_fn$;
REVOKE ALL ON FUNCTION ndjocka_internal.reject_loan_event_mutation()
  FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS ndjocka_loan_events_block_mutations
  ON public.ndjocka_loan_events;
CREATE TRIGGER ndjocka_loan_events_block_mutations
BEFORE UPDATE OR DELETE ON public.ndjocka_loan_events
FOR EACH ROW EXECUTE FUNCTION ndjocka_internal.reject_loan_event_mutation();

-- ============================================================================
-- 13. RLS AND SQL GRANTS: ADMIN READ ONLY, ALL BROWSER WRITES DENIED
-- ============================================================================
-- Policies check public.ndjocka_access at QUERY TIME (not user_metadata).
-- Existing ndjocka_access RLS permits a signed-in user to read their own role.
-- An active member without admin role and anon cannot SELECT any loan rows.
-- Client applications may read in the future but never mutate these tables
-- until the business decision register and dedicated server commands are ready.

DO $ndjocka_policies$
DECLARE
  t text;
  policy_name text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'ndjocka_loan_import_batches',
    'ndjocka_loan_requests',
    'ndjocka_loans',
    'ndjocka_loan_principal_repayments',
    'ndjocka_loan_interest_accruals',
    'ndjocka_loan_interest_receipts',
    'ndjocka_loan_guarantees',
    'ndjocka_loan_events',
    'ndjocka_loan_import_issues'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', t
    );
    EXECUTE format('GRANT SELECT ON TABLE public.%I TO authenticated', t);

    policy_name := t || '_admin_read';
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', policy_name, t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated
       USING (
         EXISTS (
           SELECT 1
           FROM public.ndjocka_access a
           WHERE a.user_id = (SELECT auth.uid())
             AND a.role = ''admin''
             AND a.status = ''active''
         )
       )',
      policy_name, t
    );
  END LOOP;
END;
$ndjocka_policies$;

-- No INSERT / UPDATE / DELETE policies. Privileged import/backend operators
-- must be designed separately, with explicit audited permissions and server
-- verification on every command. There are deliberately no SECURITY DEFINER
-- RPCs available to anon/authenticated in this design.

-- ============================================================================
-- 14. READ-ONLY SCHEMA VALIDATION CHECKS (RUN ONLY AFTER TEST ACTIVATION)
-- ============================================================================
-- -- A. Confirm nine public loan tables and forced RLS:
-- SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity
-- FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
-- WHERE n.nspname = 'public'
--   AND c.relname LIKE 'ndjocka_loan%'
--   AND c.relkind = 'r'
-- ORDER BY 1;
--
-- -- B. Confirm no privileged browser writes:
-- SELECT has_table_privilege('anon','public.ndjocka_loans','SELECT') AS anon_read,
--        has_table_privilege('authenticated','public.ndjocka_loans','SELECT') AS auth_read,
--        has_table_privilege('authenticated','public.ndjocka_loans','INSERT') AS auth_insert,
--        has_table_privilege('authenticated','public.ndjocka_loans','UPDATE') AS auth_update,
--        has_table_privilege('authenticated','public.ndjocka_loans','DELETE') AS auth_delete;
--
-- -- C. Check that the private staging schema is absent from exposed schemas
-- -- in the Supabase Data API project settings, and has no anon/auth grants.
--
-- -- D. Test as authorized admin, active member, suspended and anon identities:
-- --     admin SELECT permitted; other identities SELECT zero rows;
-- --     all browser INSERT / UPDATE / DELETE denied.
--
-- -- E. Confirm no historical data have been imported:
-- -- SELECT count(*) FROM public.ndjocka_loans;
-- -- Expected immediately after schema-only activation in isolated test DB: 0.
--
-- -- F. Future migration must separately test:
-- --     idempotency, multi-repayment concurrent race, month-of-disbursement,
-- --     5% interest example, guarantee caps and HIST-001 (P002-26 0.13 EUR).
-- --     Do not activate writes until LOAN-DEC-01..16 have been resolved.

-- ============================================================================
-- 15. ACTIVATION STATUS
-- ============================================================================
-- THIS TRANSACTION IS ACTIVATABLE ONLY IN AN ISOLATED TEST HARNESS.
-- The activation guard above rejects every database lacking the synthetic test marker.
-- Review in a sandbox/recette, preserve backup evidence, then generate an
-- approved timestamped migration for THAT environment only.
COMMIT;
