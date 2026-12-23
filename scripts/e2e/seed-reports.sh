#!/usr/bin/env bash
# Seeds synthetic PolicyReports into the cluster kyverno, to measure the
# overview at scale. Each report has four results, and one report in seven
# fails. The reports go to the namespaces scale-01 to scale-10, which hold
# nothing else. With --delete, deletes those namespaces.
#
# Usage: seed-reports.sh [--count N] [--delete]   (default count: 5000)

COUNT=5000
DELETE=false
while [[ $# -gt 0 ]]; do
  case "$1" in
    --count) COUNT="$2" && shift ;;
    --delete) DELETE=true ;;
    *) printf 'error: unknown argument %s\n' "$1" >&2 && exit 1 ;;
  esac
  shift
done

# shellcheck source=scripts/e2e/common.sh
source "$(dirname "$0")/common.sh"

NAMESPACES=10
LABEL=freelens-kyverno-e2e/seed=reports

check_identity

if [[ ${DELETE} == true ]]; then
  log "Deleting the seeded namespaces"
  kube delete namespace -l "${LABEL}" --wait=true
  exit 0
fi

[[ -z "$(kube get namespace -l "${LABEL}" -o name)" ]] || fail "the cluster holds seeded reports, run with --delete first"

log "Seeding ${COUNT} reports in ${NAMESPACES} namespaces"
for n in $(seq -f '%02g' 1 "${NAMESPACES}"); do
  kube create namespace "scale-${n}" >/dev/null
  kube label namespace "scale-${n}" "${LABEL}" >/dev/null
done

# Kyverno names a report after the UID of its resource. The UIDs here are
# synthetic, and the reports have no label managed-by, so Kyverno leaves them alone.
awk -v count="${COUNT}" -v namespaces="${NAMESPACES}" 'BEGIN {
  split("require-image-digest disallow-latest-tag restrict-image-registries check-signatures", policies, " ")
  for (i = 1; i <= count; i++) {
    uid = sprintf("5ca1e000-0000-4000-8000-%012d", i)
    ns = sprintf("scale-%02d", (i % namespaces) + 1)
    fails = (i % 7 == 0)
    printf "apiVersion: wgpolicyk8s.io/v1alpha2\nkind: PolicyReport\n"
    printf "metadata:\n  name: %s\n  namespace: %s\n", uid, ns
    printf "scope:\n  apiVersion: v1\n  kind: Pod\n  name: seed-%05d\n  namespace: %s\n  uid: %s\n", i, ns, uid
    printf "summary: {pass: %d, fail: %d, warn: 0, error: 0, skip: 0}\nresults:\n", 4 - fails, fails
    for (p = 1; p <= 4; p++) {
      result = (fails && p == 1) ? "fail" : "pass"
      printf "- source: KyvernoImageValidatingPolicy\n  policy: %s\n  rule: %s\n  result: %s\n", policies[p], policies[p], result
      printf "  scored: true\n  message: %s\n", (result == "fail") ? "Images must be pinned to a digest." : "success"
      printf "  properties: {process: background scan}\n  timestamp: {seconds: 1798000000, nanos: 0}\n"
    }
    printf "---\n"
  }
}' | kube create -f - >/dev/null

log "Seeded $(kube get policyreports -A -l '!app.kubernetes.io/managed-by' --no-headers 2>/dev/null | grep -c '^scale-') reports"
