#!/usr/bin/env bash
# Deletes the test cluster that cluster-up.sh created, and nothing else.

# shellcheck source=scripts/e2e/common.sh
source "$(dirname "$0")/common.sh"

if ! cluster_exists; then
  log "No cluster ${CLUSTER}"
  rm -f "${KUBECONFIG_FILE}"
  exit 0
fi

mkdir -p "$(dirname "${KUBECONFIG_FILE}")"
kind_ export kubeconfig --name "${CLUSTER}" --kubeconfig "${KUBECONFIG_FILE}"
check_identity

log "Deleting cluster ${CLUSTER}"
kind_ delete cluster --name "${CLUSTER}" --kubeconfig "${KUBECONFIG_FILE}"
rm -f "${KUBECONFIG_FILE}"
log "Deleted"
