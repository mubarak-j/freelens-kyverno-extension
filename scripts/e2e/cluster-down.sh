#!/usr/bin/env bash
# Deletes the test cluster that cluster-up.sh created, and nothing else. With
# --definitions, deletes the one of cluster-up-definitions.sh instead.

for arg in "$@"; do
  case "${arg}" in
    --definitions) export E2E_CLUSTER=kyverno-definitions ;;
    *) printf 'error: unknown argument %s\n' "${arg}" >&2 && exit 1 ;;
  esac
done

# shellcheck source=scripts/e2e/common.sh
source "$(dirname "$0")/common.sh"

if ! cluster_exists; then
  log "No cluster ${CLUSTER}"
  rm -f "${KUBECONFIG_FILE}" "${RESTRICTED_KUBECONFIG_FILE}"
  exit 0
fi

mkdir -p "$(dirname "${KUBECONFIG_FILE}")"
kind_ export kubeconfig --name "${CLUSTER}" --kubeconfig "${KUBECONFIG_FILE}"
check_identity

log "Deleting cluster ${CLUSTER}"
kind_ delete cluster --name "${CLUSTER}" --kubeconfig "${KUBECONFIG_FILE}"
rm -f "${KUBECONFIG_FILE}" "${RESTRICTED_KUBECONFIG_FILE}"
log "Deleted"
