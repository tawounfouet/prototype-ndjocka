#!/usr/bin/env bash
# PostgreSQL-only disposable validation of the NDJOCKA loan schema.
# NO credentials, members, loans, or Supabase production instance are used.
set -euo pipefail

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker/OrbStack compatible CLI required. Nothing has been modified." >&2
  exit 1
fi

db="ndjocka_loans_recette"
container="ndjocka-loans-recette-$$"
cleanup() {
  docker rm -f "$container" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker run --rm -d \
  --name "$container" \
  -e POSTGRES_PASSWORD=synthetic-local-password-only \
  -e POSTGRES_DB="$db" \
  postgres:17-alpine >/dev/null

ready=0
for i in $(seq 1 60); do
  # PostgreSQL's one-time init process briefly starts, then stops the server.
  # Wait for the init-complete marker to avoid SELECT racing that shutdown.
  if docker logs "$container" 2>&1 | grep -q 'PostgreSQL init process complete; ready for start up.' &&
     docker exec "$container" psql -X -U postgres -d "$db" -v ON_ERROR_STOP=1 -Atqc "SELECT 1" >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 1
done
if [ "$ready" != 1 ]; then
  echo "Local Postgres container not ready; no Supabase changes were made." >&2
  docker logs --tail 60 "$container" >&2 || true
  exit 1
fi

docker cp supabase/recette/. "$container":/tmp/recette

run_sql() {
  docker exec "$container" psql -U postgres -v ON_ERROR_STOP=1 -d "$db" -f "/tmp/recette/$1"
}

run_sql 00_bootstrap_local.sql

# The schema must reject execution against any database except the sandbox.
if docker exec "$container" psql -U postgres -v ON_ERROR_STOP=1 \
   -d postgres -f /tmp/recette/10_loans_schema_local.sql > /tmp/ndjocka_guard_test_$$.log 2>&1; then
  cat /tmp/ndjocka_guard_test_$$.log >&2
  rm -f /tmp/ndjocka_guard_test_$$.log
  echo "FAIL: recette schema guard allowed execution against postgres." >&2
  exit 1
fi
if ! grep -q 'NDJOCKA NO-GO' /tmp/ndjocka_guard_test_$$.log; then
  cat /tmp/ndjocka_guard_test_$$.log >&2
  rm -f /tmp/ndjocka_guard_test_$$.log
  echo "FAIL: schema stopped for an unexpected reason." >&2
  exit 1
fi
rm -f /tmp/ndjocka_guard_test_$$.log
echo "PASS: test schema refused wrong database"

run_sql 10_loans_schema_local.sql
run_sql 20_verify_schema_and_rls.sql
echo "PASS: disposable Postgres loan schema and RLS verification completed"
