#!/usr/bin/env bash
# What this computer and folder look like, before starting work. Changes nothing except with --fix-hooks.
set -uo pipefail
cd "$(dirname "$0")/../.."
[ "${1:-}" = "--fix-hooks" ] && git config core.hooksPath .githooks
say() { printf '%-16s %s\n' "$1" "$2"; }
say Folder "$(pwd -P)"
say Branch "$(git branch --show-current 2>/dev/null || echo 'not a git folder')"
say Unsaved "$(git status --porcelain 2>/dev/null | wc -l | tr -d ' ') file(s)"
say Hooks "$([ "$(git config core.hooksPath)" = .githooks ] && echo on || echo 'OFF: scripts/kit/doctor.sh --fix-hooks')"
for t in node python3 docker psql gh gcloud; do say "$t" "$(if command -v "$t" >/dev/null; then "$t" --version 2>&1 | sed -n 1p; else echo 'not installed'; fi)"; done
say "Docker engine" "$(docker info >/dev/null 2>&1 && echo running || echo 'not running')"
if [ -n "${DATABASE_URL:-}" ]; then say DATABASE_URL "$(printf '%s' "$DATABASE_URL" | sed -E 's#//[^@]*@#//***@#')"; else say DATABASE_URL "not set (put it on the same line as each command)"; fi
[ -L node_modules ] && say WARNING "node_modules is a link: a clean install would empty the original"
scripts/kit/proc.sh status | sed 's/^/Servers          /'
