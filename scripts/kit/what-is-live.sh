#!/usr/bin/env bash
# Prove what production runs: the commit of the newest successful build (Google Cloud Build). Read only.
#   scripts/kit/what-is-live.sh [<commit>...]    says for each commit whether it is live
# The build must be started with --substitutions=SHORT_SHA=<commit>.
set -euo pipefail
cd "$(dirname "$0")/../.."
if [ -f deploy/cloud.env ]; then . deploy/cloud.env; fi
: "${PROJECT_ID:?}" "${REGION:?}" "${SERVICE:?}"
read -r sha when <<<"$(gcloud builds list --project "$PROJECT_ID" ${BUILD_REGION:+--region "$BUILD_REGION"} --filter='status=SUCCESS' --sort-by=~createTime --limit 1 --format='value(substitutions.SHORT_SHA,createTime)')"
[ -n "${when:-}" ] || { echo "no successful build that names its commit" >&2; exit 1; }
echo "API build:  $sha ($when)"
echo "Traffic:    $(gcloud run services describe "$SERVICE" --project "$PROJECT_ID" --region "$REGION" --format='value(status.traffic[].revisionName,status.traffic[].percent)')"
echo "Web-only releases are not in this list: look at the hosting release history."
git cat-file -e "$sha^{commit}" 2>/dev/null || { echo "fetch first: commit $sha is not in this folder" >&2; exit 1; }
for c in "$@"; do if git merge-base --is-ancestor "$c" "$sha"; then echo "$c  live"; else echo "$c  NOT live"; fi; done
