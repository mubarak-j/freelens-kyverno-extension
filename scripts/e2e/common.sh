# Shared settings and helpers of the test environment scripts. Sourced, not run.
# shellcheck shell=bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
VERSIONS="${ROOT}/scripts/e2e/versions.yaml"

# The cluster of the real project is kyverno, the definitions tier is
# kyverno-definitions. A script sets E2E_CLUSTER before it sources this file.
CLUSTER="${E2E_CLUSTER:-kyverno}"
case "${CLUSTER}" in
  kyverno) KUBECONFIG_FILE="${ROOT}/.e2e/kubeconfig" ;;
  kyverno-definitions) KUBECONFIG_FILE="${ROOT}/.e2e/${CLUSTER}.kubeconfig" ;;
  *) printf 'error: unknown test cluster %s\n' "${CLUSTER}" >&2 && exit 1 ;;
esac
CONTEXT="kind-${CLUSTER}"
# The scripts use kubeconfigs of their own and never touch the developer's.
RESTRICTED_KUBECONFIG_FILE="${ROOT}/.e2e/${CLUSTER}-restricted.kubeconfig"
RESTRICTED_CONTEXT="${CONTEXT}-restricted"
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

# Applies the namespaces and the restricted user of integration/environment,
# and writes the kubeconfig of that user with a new token. Run on every up, so
# that a resumed cluster never keeps an expired token.
restricted_user() {
  local server ca token
  log "Applying integration/environment"
  kube apply -k "${ROOT}/integration/environment" >/dev/null
  server="$(kube config view --minify -o jsonpath='{.clusters[0].cluster.server}')"
  ca="$(kube config view --minify --raw -o jsonpath='{.clusters[0].cluster.certificate-authority-data}')"
  token="$(kube -n team-a create token restricted-reader --duration=24h)"
  log "Writing ${RESTRICTED_KUBECONFIG_FILE}"
  (
    umask 077
    cat >"${RESTRICTED_KUBECONFIG_FILE}" <<KUBECONFIG
apiVersion: v1
kind: Config
clusters:
- name: ${RESTRICTED_CONTEXT}
  cluster:
    server: ${server}
    certificate-authority-data: ${ca}
users:
- name: ${RESTRICTED_CONTEXT}
  user:
    token: ${token}
contexts:
- name: ${RESTRICTED_CONTEXT}
  context:
    cluster: ${RESTRICTED_CONTEXT}
    user: ${RESTRICTED_CONTEXT}
    namespace: team-a
current-context: ${RESTRICTED_CONTEXT}
KUBECONFIG
  )
  chmod 600 "${RESTRICTED_KUBECONFIG_FILE}"
}

# Runs kubectl as the restricted user.
kube_restricted() {
  mise x "kubectl@${KUBECTL_VERSION}" -- kubectl --kubeconfig "${RESTRICTED_KUBECONFIG_FILE}" --context "${RESTRICTED_CONTEXT}" "$@"
}

# Whether a list request of the restricted user is refused with 403. The
# checks send the request itself: an access review overstates the access to a
# cluster-scoped kind, also through the namespace of the context (SPEC-0001, A3).
restricted_list_denied() {
  local output
  if output="$(kube_restricted get --raw "$1" 2>&1)"; then
    return 1
  fi
  grep -q 'Forbidden' <<<"${output}" || fail "the list $1 failed, but not with 403: ${output}"
}

# Fails unless the restricted user can list policies in its namespaces, and
# cannot list them in team-c nor at the cluster scope.
check_restricted_user() {
  local ns
  for ns in team-a team-b; do
    kube_restricted get --raw "/apis/kyverno.io/v1/namespaces/${ns}/policies?limit=1" >/dev/null ||
      fail "the restricted user cannot list policies in ${ns}"
  done
  restricted_list_denied "/apis/kyverno.io/v1/namespaces/team-c/policies?limit=1" ||
    fail "the restricted user can list policies in team-c"
  restricted_list_denied "/apis/kyverno.io/v1/clusterpolicies?limit=1" ||
    fail "the restricted user can list clusterpolicies"
  restricted_list_denied "/apis/apiextensions.k8s.io/v1/customresourcedefinitions?limit=1" ||
    fail "the restricted user can list CRDs"
  log "The restricted user reads team-a and team-b only"
}
