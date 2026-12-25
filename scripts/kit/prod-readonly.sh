#!/usr/bin/env bash
# The one way to look at production data (Google Cloud SQL). Every session is read-only, so a write fails.
#   scripts/kit/prod-readonly.sh --tenant <id> -c "select ..."  |  --tenant <id> -f file.sql  |  --bypass ...  |  --check
# Settings (deploy/cloud.env, not in git): PROJECT_ID REGION SQL_INSTANCE SECRET_DATABASE_URL [TENANT_SETTING] [BYPASS_SETTING]
# With row security on, a query without a company returns no rows. That is not "no data".
set -euo pipefail
cd "$(dirname "$0")/../.."
if [ -f deploy/cloud.env ]; then . deploy/cloud.env; fi
scope=""; args=()
while [ $# -gt 0 ]; do case "$1" in
  --tenant) [[ "$2" =~ ^[A-Za-z0-9-]+$ ]] || { echo "bad company id" >&2; exit 1; }; scope="-c ${TENANT_SETTING:-app.tenant_id}=$2"; shift 2 ;;
  --bypass) scope="-c ${BYPASS_SETTING:-app.tenant_bypass}=on"; shift ;;
  --check) scope="-c application_name=check"; args=(-c "select current_database(), current_user, current_setting('default_transaction_read_only')"); shift ;;
  -c|-f) args+=("$1" "$2"); shift 2 ;;
  *) echo "unknown option $1" >&2; exit 2 ;;
esac; done
[ -n "$scope" ] || { echo "say which company: --tenant <id> (or --bypass for all)" >&2; exit 1; }
[ "${#args[@]}" -gt 0 ] || { echo "nothing to run: -c or -f" >&2; exit 1; }
: "${PROJECT_ID:?}" "${REGION:?}" "${SQL_INSTANCE:?}" "${SECRET_DATABASE_URL:?}"
PORT="${CLOUD_SQL_PROXY_PORT:-5433}"
if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then echo "port $PORT is busy: the password must not reach another server" >&2; exit 1; fi
cloud-sql-proxy --gcloud-auth --address 127.0.0.1 --port "$PORT" "$PROJECT_ID:$REGION:$SQL_INSTANCE" >/dev/null 2>&1 &
proxy=$!; trap 'kill "$proxy" 2>/dev/null || true' EXIT
up=0
for _ in $(seq 1 40); do if lsof -nP -a -p "$proxy" -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then up=1; break; fi; sleep 0.25; done
[ "$up" = 1 ] || { echo "the proxy did not start" >&2; exit 1; }
raw="$(gcloud secrets versions access latest --secret "$SECRET_DATABASE_URL" --project "$PROJECT_ID")"
login="$(RAW="$raw" python3 -I -c '
import os, shlex
from urllib.parse import urlsplit, unquote
u = urlsplit(os.environ["RAW"].strip())
for k, v in (("PGUSER", unquote(u.username or "")), ("PGPASSWORD", unquote(u.password or "")), ("PGDATABASE", u.path.lstrip("/"))):
    print(f"export {k}={shlex.quote(v)}")')"
eval "$login"; unset raw login
PGHOST=127.0.0.1 PGPORT="$PORT" PGOPTIONS="-c default_transaction_read_only=on -c statement_timeout=15000 $scope" psql -v ON_ERROR_STOP=1 "${args[@]}"
