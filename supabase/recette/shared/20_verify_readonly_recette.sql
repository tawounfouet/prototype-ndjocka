-- Read-only verification on the shared project. Run after the additive DDL.
DO $verify$
DECLARE
  target text;
BEGIN
  IF (SELECT count(*) FROM public.ndjocka_members) <> 23
     OR (SELECT count(*) FROM public.ndjocka_access) <> 8 THEN
    RAISE EXCEPTION 'Existing members/access count changed';
  END IF;
  IF (SELECT count(*) FROM public.ndjocka_recette_members) <> 3
     OR (SELECT count(*) FROM public.ndjocka_loans) <> 2
     OR (SELECT sum(principal_initial) FROM public.ndjocka_loans) <> 1500.00 THEN
    RAISE EXCEPTION 'Synthetic fixtures unexpected';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.ndjocka_loans l
    LEFT JOIN public.ndjocka_recette_members r ON r.member_ref=l.member_ref
    WHERE r.member_ref IS NULL OR l.dataset_kind <> 'synthetic_recette'
       OR l.source_status <> 'SYNTHETIC_RECETTE'
       OR l.source_kind <> 'app' OR l.disbursed_on IS NOT NULL
  ) THEN RAISE EXCEPTION 'Synthetic-only isolation not intact'; END IF;
  FOR target IN SELECT unnest(ARRAY['ndjocka_loans','ndjocka_recette_members']) LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace n ON c.relnamespace=n.oid
      WHERE n.nspname='public' AND c.relname=target
        AND c.relrowsecurity AND c.relforcerowsecurity
    ) THEN RAISE EXCEPTION 'RLS missing for %',target; END IF;
    IF has_table_privilege('anon',format('public.%I',target),'SELECT')
       OR has_table_privilege('authenticated',format('public.%I',target),'INSERT')
       OR has_table_privilege('authenticated',format('public.%I',target),'UPDATE')
       OR has_table_privilege('authenticated',format('public.%I',target),'DELETE')
    THEN RAISE EXCEPTION 'Client permission too broad for %',target; END IF;
  END LOOP;
  IF has_schema_privilege('anon','ndjocka_staging','USAGE') OR
     has_schema_privilege('authenticated','ndjocka_staging','USAGE') THEN
    RAISE EXCEPTION 'Staging exposed';
  END IF;
  RAISE NOTICE 'PASS: existing 23/8 untouched; synthetic 3/2 RLS only';
END;
$verify$;
