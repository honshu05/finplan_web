#!/usr/bin/env bash
# A throwaway PostgreSQL for this folder only. Name and port come from the folder, so two worktrees never share one.
#   scripts/kit/test-db.sh up | url | psql | down        TEST_DB_PORT / TEST_DB_IMAGE override
#   scripts/kit/test-db.sh copy <local source url>        fill it from a LOCAL development database (only read there)
# Use:  DATABASE_URL="$(scripts/kit/test-db.sh url)" npm run verify:all
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd -P)"
KEY="$(printf '%s' "$ROOT" | cksum | cut -d' ' -f1)"
NAME="testdb-$KEY"
PORT="${TEST_DB_PORT:-$((20000 + KEY % 20000))}"
DB="app_test"
URL="postgresql://postgres:testpw@127.0.0.1:${PORT}/${DB}"
mine() { [ "$(docker inspect -f '{{ index .Config.Labels "app.folder" }}' "$NAME" 2>/dev/null)" = "$ROOT" ]; }
case "${1:-}" in
  url) echo "$URL" ;;
  up)
    if mine; then docker start "$NAME" >/dev/null
    else
      if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then echo "port $PORT is busy: set TEST_DB_PORT" >&2; exit 1; fi
      docker run -d --name "$NAME" --label "app.folder=$ROOT" -e POSTGRES_PASSWORD=testpw -e POSTGRES_DB="$DB" -p "127.0.0.1:${PORT}:5432" "${TEST_DB_IMAGE:-postgres:16-alpine}" >/dev/null
    fi
    for _ in $(seq 1 60); do
      if docker exec "$NAME" psql -h 127.0.0.1 -U postgres -d "$DB" -tc "select 1" >/dev/null 2>&1; then echo "$URL"; exit 0; fi
      sleep 0.5
    done
    echo "the database did not start" >&2; exit 1 ;;
  copy)
    case "${2:-}" in *@localhost[:/]*|*@127.0.0.1[:/]*) ;; *) echo "refused: copy only from a local database" >&2; exit 1 ;; esac
    mine || { echo "run 'up' first" >&2; exit 1; }
    docker exec "$NAME" psql -q -U postgres -c "drop database if exists $DB with (force)" -c "create database $DB"
    pg_dump "$2" --no-owner --no-privileges -Fc | docker exec -i "$NAME" pg_restore -U postgres -d "$DB" --no-owner
    echo "copied" ;;
  psql) mine || { echo "not running" >&2; exit 1; }; shift; docker exec -i "$NAME" psql -U postgres -d "$DB" "$@" ;;
  down) if mine; then docker rm -fv "$NAME" >/dev/null; echo "removed $NAME"; else echo "nothing of this folder to remove"; fi ;;
  *) sed -n 2,5p "$0"; exit 2 ;;
esac
