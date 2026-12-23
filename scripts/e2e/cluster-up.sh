#!/usr/bin/env bash
# Creates the test cluster with Kyverno and the objects of examples/environment.
# Kyverno 1.20 accepts no new legacy policy, so the objects are created on the
# legacy release first, and Kyverno is then upgraded to the reviewed release.
# With --no-upgrade, the cluster stays on the legacy release.
# Run again, it resumes.

# shellcheck source=scripts/e2e/common.sh
source "$(dirname "$0")/common.sh"

UPGRADE=true
for arg in "$@"; do
  case "${arg}" in
    --no-upgrade) UPGRADE=false ;;
    *) fail "unknown argument ${arg}" ;;
  esac
done

KYVERNO_CHART="$(pin kyverno)"
KYVERNO_LEGACY_CHART="$(pin kyvernoLegacy)"
KYVERNO_VALUES=(
  --set features.policyExceptions.enabled=true
  --set 'features.policyExceptions.namespace=*'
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
    --from-literal=createdBy=scripts/e2e/cluster-up.sh >/dev/null
fi
check_identity

installed="$(helm_ list -n kyverno -o json | mise x -- yq -p json -r '.[] | select(.name == "kyverno") | .chart')"

if [[ ${installed} == "kyverno-${KYVERNO_CHART}" ]]; then
  [[ ${UPGRADE} == true ]] ||
    fail "Kyverno is at chart ${KYVERNO_CHART} already. Run pnpm e2e:cluster:down first."
  log "Kyverno is at chart ${KYVERNO_CHART} already"
else
  if [[ -z ${installed} ]]; then
    log "Installing Kyverno chart ${KYVERNO_LEGACY_CHART}"
    helm_ upgrade --install kyverno kyverno --repo https://kyverno.github.io/kyverno/ \
      --version "${KYVERNO_LEGACY_CHART}" -n kyverno --create-namespace "${KYVERNO_VALUES[@]}" \
      --wait --timeout 10m >/dev/null
  elif [[ ${installed} != "kyverno-${KYVERNO_LEGACY_CHART}" ]]; then
    fail "Kyverno chart ${installed} is neither ${KYVERNO_LEGACY_CHART} nor ${KYVERNO_CHART}"
  fi

  log "Applying examples/environment"
  kube apply -k "${ROOT}/examples/environment" 2>&1 | grep -v '^Warning: ' || true
  kube wait --for=condition=Ready clusterpolicy --all --timeout=120s >/dev/null
  kube wait --for=condition=Ready policy --all -A --timeout=120s >/dev/null
  kube -n probe-audit rollout status deployment --timeout=180s >/dev/null

  # Each request must be denied by a Kyverno webhook, so that a blocked request
  # event exists. Any other failure, such as a lost connection, does not count.
  blocked() {
    local name="$1" output
    shift
    if output="$("$@" 2>&1)"; then
      fail "the request ${name} was admitted, but a policy must block it"
    fi
    grep -q 'admission webhook ".*kyverno.*" denied the request' <<<"${output}" ||
      fail "the request ${name} failed, but not by a Kyverno denial: ${output}"
    log "Blocked as expected: ${name}"
  }
  blocked "Pod probe-enforce/blocked-named" \
    kube -n probe-enforce run blocked-named --image=registry.k8s.io/pause:3.10 --restart=Never
  blocked "Pod probe-enforce/blocked-gen-*" \
    kube create -f "${ROOT}/scripts/e2e/blocked-generate-name.yaml"
  blocked "Deployment probe-enforce/blocked-deploy" \
    kube -n probe-enforce create deployment blocked-deploy --image=registry.k8s.io/pause:3.10
  blocked "Pod probe-enforce/ivp-blocked" \
    kube -n probe-enforce run ivp-blocked --image=docker.io/library/busybox:1.37 --labels=team=probe --restart=Never
  blocked "Pod probe-enforce/ivp-latest" \
    kube -n probe-enforce run ivp-latest --image=registry.k8s.io/pause:latest --labels=team=probe --restart=Never

  log "Waiting for the report of Deployment probe-audit/audit-fails"
  for _ in $(seq 60); do
    results="$(kube -n probe-audit get policyreports -o json |
      mise x -- yq -p json '[.items[] | select(.scope.kind == "Deployment" and .scope.name == "audit-fails") | .results[] | select(.source == "kyverno")] | length')"
    [[ ${results} -gt 0 ]] && break
    sleep 5
  done
  [[ ${results} -gt 0 ]] || fail "no legacy report result for Deployment probe-audit/audit-fails"

  if [[ ${UPGRADE} == true ]]; then
    log "Upgrading Kyverno to chart ${KYVERNO_CHART}"
    helm_ upgrade kyverno kyverno --repo https://kyverno.github.io/kyverno/ \
      --version "${KYVERNO_CHART}" -n kyverno "${KYVERNO_VALUES[@]}" \
      --set upgrade.acknowledgeLegacyPoliciesNotEnforced=true --wait --timeout 10m >/dev/null
  fi
fi

kube -n kyverno rollout status deployment --timeout=300s >/dev/null
restricted_user
check_restricted_user
log "Ready: kubeconfig ${KUBECONFIG_FILE}, context ${CONTEXT}"
log "Restricted: kubeconfig ${RESTRICTED_KUBECONFIG_FILE}, context ${RESTRICTED_CONTEXT}"
