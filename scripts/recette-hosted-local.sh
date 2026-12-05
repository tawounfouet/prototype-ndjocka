#!/usr/bin/env bash
# Synthetic hosted schema replay on a disposable container, no network/real data.
set -euo pipefail
repo_root="$(cd "$(dirname "$0")/.." && pwd)"
command -v docker >/dev/null || { echo "Docker required" >&2; exit 1; }
name="ndjocka-hosted-recette-ci-$$"
cleanup() { docker rm -f "$name" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker run -d --name "$name" --network none \
  -e POSTGRES_PASSWORD=ci_synthetic_only \
  -e POSTGRES_DB=ndjocka_hosted_recette_ci \
  postgres:16-alpine >/dev/null
ready=0
for i in $(seq 1 60); do
  if docker logs "$name" 2>&1 | grep -q 'PostgreSQL init process complete; ready for start up.' &&
     docker exec "$name" psql -X -U postgres -d ndjocka_hosted_recette_ci \
       -v ON_ERROR_STOP=1 -Atqc 'SELECT 1' >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 1
done
if [[ "$ready" != 1 ]]; then
  echo "Disposable PostgreSQL did not reach readiness" >&2
  docker logs --tail 35 "$name" >&2 || true
  exit 1
fi
psql_file() {
  docker exec -i "$name" psql -X -U postgres -d ndjocka_hosted_recette_ci \
    -v ON_ERROR_STOP=1 < "$repo_root/$1"
}
psql_file supabase/recette/hosted/00_ci_fake_auth.sql
psql_file supabase/migrations/20261204_001_ndjocka_auth_access.sql
psql_file supabase/migrations/20261204210526_ndjocka_members_source_2026.sql
psql_file supabase/recette/hosted/10_bootstrap_synthetic_only.sql
psql_file supabase/recette/hosted/20_loans_schema_readonly.sql
psql_file supabase/recette/hosted/30_seed_synthetic_loans.sql
psql_file supabase/recette/hosted/30_seed_synthetic_loans.sql
psql_file supabase/recette/hosted/40_verify_hosted_schema_rls.sql
psql_file supabase/recette/hosted/50_ci_test_roles_rls.sql
echo "PASS: hosted synthetic schema, 2 loans, idempotent seed, RLS roles"
