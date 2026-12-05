-- CI synthetic representation of existing state, NEVER real PII.
BEGIN;
DO $g$ BEGIN IF current_database() <> 'ndjocka_shared_recette_ci'
 THEN RAISE EXCEPTION 'REFUSED CI only'; END IF; END; $g$;
INSERT INTO public.ndjocka_members
 (member_ref,first_name,last_name,source_spreadsheet_id,source_sheet,source_row,source_sha256)
SELECT 'M'||lpad(n::text,3,'0')||'-26','Synthetic','Person',
 '1w9SiLP6gQxAlwq9UrOSFMIqZ0OOCJ03W','CI fixture',n+2,repeat('0',64)
FROM generate_series(1,23) n;
-- Nine synthetic Auth identities, including the three role-test principals.
INSERT INTO auth.users(id)
SELECT CASE n
 WHEN 1 THEN '11111111-1111-4111-8111-111111111111'::uuid
 WHEN 2 THEN '22222222-2222-4222-8222-222222222222'::uuid
 WHEN 3 THEN '33333333-3333-4333-8333-333333333333'::uuid
 ELSE ('00000000-0000-4000-8000-' || lpad(n::text,12,'0'))::uuid
 END
FROM generate_series(1,9) n;

INSERT INTO public.ndjocka_access(user_id,role,status)
SELECT CASE n
 WHEN 1 THEN '11111111-1111-4111-8111-111111111111'::uuid
 WHEN 2 THEN '22222222-2222-4222-8222-222222222222'::uuid
 WHEN 3 THEN '33333333-3333-4333-8333-333333333333'::uuid
 ELSE ('00000000-0000-4000-8000-' || lpad(n::text,12,'0'))::uuid
 END,
 CASE WHEN n IN (1,3) THEN 'admin' ELSE 'member' END,
 CASE WHEN n=3 THEN 'suspended' WHEN n=4 THEN 'pending' ELSE 'active' END
FROM generate_series(1,8) n;
COMMIT;
