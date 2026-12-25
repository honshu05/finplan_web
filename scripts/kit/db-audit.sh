#!/usr/bin/env bash
# Company separation and table health, on the database in DATABASE_URL. Fails when a rule is broken.
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${DATABASE_URL:?set it on the same line, to a throwaway database}"
url="$(printf '%s' "$DATABASE_URL" | sed -E 's#^postgresql\+[a-z0-9]+://#postgresql://#')"
get() { node -p "JSON.parse(require('fs').readFileSync('kit.config.json','utf8')).tenancy?.$1 ?? ''"; }
column="$(get column)"; role="$(get runtimeRole)"; bad=0
check() {
  local file="$1" out; shift
  out="$(psql "$url" -XAtq -v ON_ERROR_STOP=1 "$@" -f "$file")"
  if [ -n "$out" ]; then echo "$file:"; printf '%s\n' "$out" | sed 's/^/  x /'; bad=1; fi
}
if [ -n "$column" ]; then check scripts/db/row-security.sql -v column="$column" -v role="$role"; fi
check scripts/db/health.sql
if [ "$bad" = 0 ]; then echo "db-audit: PASS"; else echo "db-audit: FAIL"; exit 1; fi
