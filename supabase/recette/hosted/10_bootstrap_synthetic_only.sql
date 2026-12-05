-- NDJOCKA hosted recette: ONE-TIME bootstrap on a NEW ISOLATED Supabase branch.
-- Never apply to project rfsjnuvtbqqgxlkbpeee (23 real members).
-- First run scripts/recette/guard_hosted_target.py against the exact project ID.
-- This bootstrap is deliberately refused if ANY user/member/access record exists.
BEGIN;

DO $guard$
BEGIN
  IF to_regclass('public.ndjocka_members') IS NULL OR
     to_regclass('public.ndjocka_access') IS NULL OR
     to_regclass('auth.users') IS NULL THEN
    RAISE EXCEPTION 'REFUSED: expected clean Supabase auth/member migrations';
  END IF;
  IF EXISTS (SELECT 1 FROM public.ndjocka_members) OR
     EXISTS (SELECT 1 FROM public.ndjocka_access) OR
     EXISTS (SELECT 1 FROM auth.users) THEN
    RAISE EXCEPTION 'REFUSED: not an empty hosted synthetic recipe project';
  END IF;
  IF to_regclass('public.ndjocka_recette_only_sentinel') IS NOT NULL THEN
    RAISE EXCEPTION 'REFUSED: hosted recette bootstrap already initialized';
  END IF;
END;
$guard$;

CREATE TABLE public.ndjocka_recette_only_sentinel (
  id integer PRIMARY KEY CHECK (id = 1),
  environment text NOT NULL CHECK (environment = 'hosted_synthetic_only'),
  initialized_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.ndjocka_recette_only_sentinel (id, environment)
VALUES (1, 'hosted_synthetic_only');

ALTER TABLE public.ndjocka_recette_only_sentinel ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ndjocka_recette_only_sentinel FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ndjocka_recette_only_sentinel
  FROM PUBLIC, anon, authenticated;

-- Synthetic persons only. Source spreadsheet ID is deliberately NOT the real Drive ID.
INSERT INTO public.ndjocka_members (
  member_ref, first_name, last_name, association_function,
  source_spreadsheet_id, source_sheet, source_row, source_sha256
) VALUES
 ('M001-99', 'Test', 'Alpha', 'Membre de recette', 'synthetic-only',
  'test-fixtures', 1001, repeat('0',64)),
 ('M002-99', 'Test', 'Beta', 'Membre de recette', 'synthetic-only',
  'test-fixtures', 1002, repeat('0',64)),
 ('M003-99', 'Test', 'Gamma', 'Membre de recette', 'synthetic-only',
  'test-fixtures', 1003, repeat('0',64));
COMMIT;
