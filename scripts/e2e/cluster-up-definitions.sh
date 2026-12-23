#!/usr/bin/env bash
# Creates the definitions tier: a kind cluster with the CRDs of Kyverno and no
# controller, the namespaces and the restricted user of integration/environment.
# The sessions place their own objects there. Run again, it resumes.

export E2E_CLUSTER=kyverno-definitions
# shellcheck source=scripts/e2e/common.sh
source "$(dirname "$0")/common.sh"

KYVERNO_CHART="$(pin kyverno)"

# Each version that the CRDs serve, as <plural>.<group>=<version>:<version>.
SERVED=(
  clusterpolicies.kyverno.io=v1:v2beta1
  policies.kyverno.io=v1:v2beta1
  policyexceptions.kyverno.io=v2:v2beta1
  imagevalidatingpolicies.policies.kyverno.io=v1:v1beta1:v1alpha1
  namespacedimagevalidatingpolicies.policies.kyverno.io=v1:v1beta1
  policyexceptions.policies.kyverno.io=v1:v1beta1:v1alpha1
  policyreports.wgpolicyk8s.io=v1alpha2
  clusterpolicyreports.wgpolicyk8s.io=v1alpha2
)

mkdir -p "$(dirname "${KUBECONFIG_FILE}")"

if cluster_exists; then
  log "Cluster ${CLUSTER} exists, resuming"
  kind_ export kubeconfig --name "${CLUSTER}" --kubeconfig "${KUBECONFIG_FILE}"
else
  log "Creating cluster ${CLUSTER} (kindest/node:v${KUBERNETES_VERSION})"
  kind_ create cluster --name "${CLUSTER}" --image "kindest/node:v${KUBERNETES_VERSION}" \
    --kubeconfig "${KUBECONFIG_FILE}" --wait 180s
  kube -n "${MARKER_NAMESPACE}" create configmap "${MARKER_NAME}" \
    --from-literal=createdBy=scripts/e2e/cluster-up-definitions.sh >/dev/null
fi
check_identity

# The CRDs come from the published chart, its subcharts crds and kyverno-api.
# The classic CRDs are too large for a client-side apply.
log "Applying the CRDs of Kyverno chart ${KYVERNO_CHART}"
helm_ template kyverno kyverno --repo https://kyverno.github.io/kyverno/ --version "${KYVERNO_CHART}" \
  -n kyverno --set crds.install=true |
  mise x -- yq 'select(.kind == "CustomResourceDefinition")' |
  kube apply --server-side --force-conflicts -f - >/dev/null
kube wait --for=condition=Established crd --all --timeout=120s >/dev/null

for entry in "${SERVED[@]}"; do
  crd="${entry%%=*}"
  want="${entry#*=}"
  have="$(kube get crd "${crd}" -o jsonpath='{range .spec.versions[?(@.served==true)]}{.name}{","}{end}')"
  for version in ${want//:/ }; do
    [[ ",${have}" == *",${version},"* ]] || fail "the cluster does not serve ${crd} ${version} (it serves ${have%,})"
  done
done
log "The cluster serves every kind and version that the extension models"

restricted_user
check_restricted_user

log "Ready: kubeconfig ${KUBECONFIG_FILE}, context ${CONTEXT}"
log "Restricted: kubeconfig ${RESTRICTED_KUBECONFIG_FILE}, context ${RESTRICTED_CONTEXT}"
