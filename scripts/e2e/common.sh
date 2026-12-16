# Shared settings and helpers of the test environment scripts. Sourced, not run.
# shellcheck shell=bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
VERSIONS="${ROOT}/scripts/e2e/versions.yaml"

CLUSTER=kyverno
CONTEXT="kind-${CLUSTER}"
# The scripts use a kubeconfig of their own and never touch the developer's.
KUBECONFIG_FILE="${ROOT}/.e2e/kubeconfig"
MARKER_NAMESPACE=kube-system
MARKER_NAME=freelens-kyverno-e2e

pin() {
  mise x -- yq -r ".$1" "${VERSIONS}"
}

KIND_VERSION="$(pin kind)"
KUBERNETES_VERSION="$(pin kubernetes)"
HELM_VERSION="$(pin helm)"
KUBECTL_VERSION="${KUBERNETES_VERSION}"

log() {
  printf '%s %s\n' "$(date +%H:%M:%S)" "$*"
}

fail() {
  printf 'error: %s\n' "$*" >&2
  exit 1
}

kind_() {
  mise x "kind@${KIND_VERSION}" -- kind "$@"
}

# Every cluster call names the kubeconfig and the context of the test cluster.
kube() {
  mise x "kubectl@${KUBECTL_VERSION}" -- kubectl --kubeconfig "${KUBECONFIG_FILE}" --context "${CONTEXT}" "$@"
}

helm_() {
  mise x "helm@${HELM_VERSION}" -- helm --kubeconfig "${KUBECONFIG_FILE}" --kube-context "${CONTEXT}" "$@"
}

cluster_exists() {
  grep -qx "${CLUSTER}" <<<"$(kind_ get clusters 2>/dev/null)"
}

# Refuses a target that is not the local kind cluster these scripts created.
check_identity() {
  local server host
  server="$(kube config view --minify -o jsonpath='{.clusters[0].cluster.server}')"
  host="${server#https://}"
  host="${host%%:*}"
  case "${host}" in
    127.0.0.1 | localhost) ;;
    *) fail "the API server ${server} is not local" ;;
  esac
  kube get node "${CLUSTER}-control-plane" -o name >/dev/null ||
    fail "the cluster has no node ${CLUSTER}-control-plane"
  kube -n "${MARKER_NAMESPACE}" get configmap "${MARKER_NAME}" -o name >/dev/null 2>&1 ||
    fail "the cluster ${CLUSTER} was not created by these scripts (no ConfigMap ${MARKER_NAMESPACE}/${MARKER_NAME})"
}
