# SPEC-0003: Test environment, the definitions tier and the fixtures

- **Status:** Draft
- **Milestone:** `M1` (see [ROADMAP.md](../development/ROADMAP.md))
- **Reviewed project:** Kyverno `v1.20.0` (commit `f666af0`), chart `3.10.0`
- **Freelens:** `v2.1.0` (commit `c4700f9`)
- **Dependencies:** [SPEC-0001](SPEC-0001-reconnaissance.md)
- **Approval:** Pending

## Goal

A contributor and CI can create, in a few minutes, a local kind cluster with the definitions of Kyverno and no controller. The sessions in Freelens place static objects there and test the views, as an admin and as a restricted user. The cluster with the real Kyverno, which `pnpm e2e:cluster:up` already creates, runs the few tests that need a controller.

## Upstream reference

- The kit, `docs/testing.md` at `v0.1.9`: the two tiers, the commands and the rules of a capture.
- The kit, `docs/safety.md` at `v0.1.9`: a disposable cluster, never the current context, down deletes only what up created.
- The published Kyverno chart `3.10.0`, from `https://kyverno.github.io/kyverno/`, for the CRDs. Nothing from it is copied into the repository.
- SPEC-0001: the kinds (R6.1 to R6.3), the roles (R6.5 to R6.14), the restricted user (P5.4, P5.5, P6.9) and the status shapes (R2, P3).

## Scope

Included:

- The definitions tier: a kind cluster, its scripts and its commands.
- The restricted user of both tiers, with a kubeconfig of its own.
- The fixtures of the definitions tier: where they live, what they hold and how their status is written.
- The changes to the integration helpers and to CI that the views need.
- The job of CI for the tier of the real project.
- `docs/development/TESTING.md`, which the implementation creates.

Excluded:

- The fixtures of each view. Each spec of a view brings its own, under the rules below.
- A script that captures fixtures from the real project. The first fixtures are written from the facts of SPEC-0001. A capture script comes with the first view whose states SPEC-0001 does not record.
- The demo cluster and `pnpm demo:up`. They come with the pass before the milestone review.
- The 5,000 reports of spike S2. They belong to the spec of the overview.

## Design

### The two tiers

| Tier             | Command                           | Cluster               | Context                    | Kubeconfig                    |
| ---------------- | --------------------------------- | --------------------- | -------------------------- | ----------------------------- |
| Definitions only | `pnpm e2e:cluster:up:definitions` | `kyverno-definitions` | `kind-kyverno-definitions` | `.e2e/definitions.kubeconfig` |
| The real project | `pnpm e2e:cluster:up`             | `kyverno`             | `kind-kyverno`             | `.e2e/kubeconfig`             |

The two clusters have different names, so both can run on one machine. `pnpm e2e:cluster:down` takes `--definitions` to delete the first one. Each cluster carries the marker ConfigMap of `scripts/e2e/common.sh`, and each script checks its identity before it acts.

### The definitions tier

`scripts/e2e/cluster-up-definitions.sh` does these steps. Run again, it resumes:

1. It creates the kind cluster at the pinned Kubernetes, with the marker ConfigMap.
2. It renders the published chart at the pinned `kyverno` version with `helm template`. It keeps the objects of kind `CustomResourceDefinition` only, and applies them.
3. It checks that the cluster serves every kind of R6.1 to R6.3, with each version that R1 records.
4. It applies `integration/environment/`: the namespaces, the restricted user and its roles.
5. It writes the kubeconfig of the restricted user (below).

No Kyverno controller, webhook or Deployment runs there. The CRDs of Kyverno have no conversion webhook at `v1.20.0`, so the API server serves every version alone. The implementation checks that the published chart holds every CRD that step 3 needs.

### The restricted user

Both tiers have the same user, as in probe P5:

- A ServiceAccount `restricted-reader` in the namespace `team-a`.
- A ClusterRole `kyverno-test:read` with `get`, `list` and `watch` on the namespaced Kyverno kinds of R6.1 to R6.3, and on `events`. The definitions tier has no chart, so the `view` role does not carry the Kyverno kinds (R6.6). This role does it instead.
- A RoleBinding of `view` and one of `kyverno-test:read` in each of `team-a` and `team-b`.
- No access at the cluster scope, so the user cannot list CRDs or cluster-scoped kinds (P5.5).

The script writes `.e2e/<cluster>-restricted.kubeconfig`, with a token from `kubectl create token` that lasts 24 hours. Its context is `kind-<cluster>-restricted`, with `team-a` as its namespace. Git ignores `.e2e/`. The token reaches only the local kind cluster, and the script never prints it.

The real project tier keeps `probe-reader` of `examples/environment/` for the probes of SPEC-0001. It gains `restricted-reader` too, so that one session runs on both tiers.

### Fixtures

- The fixtures of a view live in `integration/fixtures/<view>/`, as YAML with the status separate from the object.
- A session applies the object, then writes the status through the `status` subresource, because no controller writes it (R1.10). It deletes its objects at the end.
- A status holds only what Kyverno writes in that state, each field from a fact of SPEC-0001 or from a capture. A comment on the fixture names the fact.
- A value that the schema rejects is tested at the unit layer, never in a fixture.
- Every name is synthetic. No fixture holds data read from a real cluster.

### The integration helpers

`integration/__tests__/extension-helpers.ts` gains:

- the restricted cluster, found in the catalog as `kind-<name>-restricted`, next to `kind-<name>`
- the accessible namespaces of that cluster, `team-a` and `team-b`, set before the session opens it (P6.9)
- a helper that applies a fixture and writes its status, and one that removes it
- a helper that records the count and the `resourceVersion` of the objects of a kind, and one that compares two records.

The implementation of the helpers settles how a session sets the accessible namespaces. The host reads them from the catalog entity of the cluster. If no session can set them, the profile of Freelens dev is seeded with them, as the integration tests already seed the kubeconfig syncs.

### CI

- `integration-tests.yaml` replaces its own kind cluster with `pnpm e2e:cluster:up:definitions`. It seeds the profile with both kubeconfigs and runs the sessions with `TEST_KIND_CLUSTER_NAME=kyverno-definitions`.
- A new job, `kyverno tests`, runs `pnpm e2e:cluster:up` and the sessions of the real project with `TEST_KIND_CLUSTER_NAME=kyverno`. It runs on `main`, every night, and on a pull request that changes `scripts/e2e/`, `examples/environment/` or a test of the real project. This follows the table of the kit.
- The Kyverno version of both tiers comes from `scripts/e2e/versions.yaml`, which Renovate follows.

### Safety

Every script works only on the kind cluster it created, through its own kubeconfig and context. It checks the marker before it acts. Down deletes that cluster and its kubeconfigs, and nothing else. No script reads the current context or the kubeconfig of the developer. The restricted token stays on the machine and expires.

## Tests

- `scripts/e2e/cluster-up-definitions.sh` ends with its own checks: every kind is served, the restricted user can list `policies` in `team-a`, and it cannot list `clusterpolicies` or CRDs. Each check is seen failing once, with the broken line printed.
- `check_identity` refuses a cluster without the marker. Seen failing once on a kind cluster that the scripts did not create.
- `integration/__tests__/environment.tests.ts`: as the admin, the session opens the definitions cluster in Freelens. As the restricted user, it opens the restricted cluster, and the namespace filter offers `team-a` and `team-b` only. Neither process logs an error.
- The CI jobs run green on a branch before the diff is reviewed.

## Notes and deviations

- 2026-12-15, decision of the maintainer: the sessions of the views run on the definitions tier.
- 2026-12-15, decision of the maintainer: every test runs on the local kind clusters. A check on a real cluster is the last step of the roadmap.
- 2026-12-15, decision of the agent: the definitions tier is a second cluster, `kyverno-definitions`, so that it does not replace the cluster of the real project.
