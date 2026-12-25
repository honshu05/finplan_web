#!/usr/bin/env bash
# One branch and one folder per piece of work; the base folder never changes branch.
#   scripts/kit/worktree.sh new <ID> [short-name]    scripts/kit/worktree.sh list    scripts/kit/worktree.sh remove <ID>
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
BASE="$(node -p 'JSON.parse(require("fs").readFileSync("kit.config.json","utf8")).app.productionBranch')"
HOME_DIR="$(cd "$(git rev-parse --git-common-dir)/.." && pwd -P)"
case "${1:-}" in
  new)
    id="$2"; branch="feature/${id}${3:+-$3}"; dir="$(dirname "$HOME_DIR")/$(basename "$HOME_DIR")_${id}"
    if [ -e "$dir" ]; then echo "$dir already exists" >&2; exit 1; fi
    from="$BASE"
    if git remote get-url origin >/dev/null 2>&1; then git fetch -q origin; if git rev-parse -q --verify "origin/$BASE" >/dev/null; then from="origin/$BASE"; fi; fi
    git worktree add --no-track "$dir" -b "$branch" "$from"
    echo; echo "Folder: $dir"; echo "Branch: $branch (from $from)"
    echo "Next:   install dependencies there (never link node_modules), then scripts/kit/test-db.sh up" ;;
  list) git worktree list ;;
  remove)
    dir="$(dirname "$HOME_DIR")/$(basename "$HOME_DIR")_$2"
    if [ ! -d "$dir" ]; then echo "$dir is not there" >&2; exit 1; fi
    if [ -n "$(git -C "$dir" status --porcelain)" ]; then echo "$dir has unsaved work:" >&2; git -C "$dir" status --short >&2; exit 1; fi
    if docker info >/dev/null 2>&1; then (cd "$dir" && scripts/kit/test-db.sh down); else echo "Docker is not running: a test database may be left behind"; fi
    git worktree remove "$dir"; echo "removed $dir (the branch is kept)" ;;
  *) sed -n 2,3p "$0"; exit 2 ;;
esac
