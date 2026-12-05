#!/usr/bin/env bash
# Test ONLY in a disposable, unexposed PostgreSQL container. No real data imported.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
name="ndjocka-shared-ci-$$"
cleanup() { docker rm -f "$name" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker run -d --name "$name" --network none \
  -e POSTGRES_PASSWORD=synthetic_ci_only \
  -e POSTGRES_DB=ndjocka_shared_recette_ci postgres:16-alpine >/dev/null
ready=0
for i in $(seq 1 60); do
  if docker logs "$name" 2>&1 | grep -q 'PostgreSQL init process complete; ready for start up.' &&
     docker exec "$name" psql -X -U postgres -d ndjocka_shared_recette_ci \
       -v ON_ERROR_STOP=1 -Atqc 'SELECT 1' >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 1
done
if [[ "$ready" != 1 ]]; then
 echo "Disposable DB did not initialize" >&2
 docker logs --tail 30 "$name" >&2 || true
 exit 1
fi
psql_file() {
 docker exec -i "$name" psql -X -U postgres -d ndjocka_shared_recette_ci \
  -v ON_ERROR_STOP=1 < "$root/$1"
}
psql_file supabase/recette/shared/00_ci_fake_auth.sql
psql_file supabase/migrations/20261204_001_ndjocka_auth_access.sql
psql_file supabase/migrations/20261204210526_ndjocka_members_source_2026.sql
psql_file supabase/recette/shared/05_ci_seed_existing_state.sql
psql_file supabase/recette/shared/10_additive_readonly_recette.sql
psql_file supabase/recette/shared/15_loans_member_ref_index.sql
psql_file supabase/recette/shared/20_verify_readonly_recette.sql
psql_file supabase/recette/shared/30_ci_roles.sql
psql_file supabase/recette/historical/20_create_historical_source_readonly.sql
psql_file supabase/recette/historical/30_ci_source_rls.sql
echo "PASS: free-project baseline + historical-source read-only SQL and RLS local"
