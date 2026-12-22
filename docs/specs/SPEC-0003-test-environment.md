# SPEC-0003: Test environment, the definitions tier and the fixtures

- **Status:** Implemented
- **Milestone:** `M1` (see [ROADMAP.md](../development/ROADMAP.md))
- **Reviewed project:** Kyverno `v1.20.0` (commit `f666af0`), chart `3.10.0`
- **Freelens:** `v2.1.0` (commit `c4700f9`)
- **Dependencies:** [SPEC-0001](SPEC-0001-reconnaissance.md)
- **Approval:** the maintainer, 2026-12-15, the spec as drafted

## Goal

A contributor and CI can create, in a few minutes, a local kind cluster with the definitions of Kyverno and no controller. The sessions in Freelens place static objects there and test the views, as an admin and as a restricted user. The cluster with the real Kyverno, which `pnpm e2e:cluster:up` already creates, runs the few tests that need a controller.

## Upstream reference

- The kit, `docs/testing.md` at `v0.1.9`: the two tiers, the commands, what runs when, and the rules of a capture.
- The kit, `docs/safety.md` at `v0.1.9`: a disposable cluster, never the current context, down deletes only what up created, no credentials in artifacts.
- The published Kyverno chart `3.10.0`, from `https://kyverno.github.io/kyverno/`, for the CRDs. Nothing from it is copied into the repository.
- SPEC-0001: the kinds (R6.1 to R6.3), the roles (R6.5 to R6.14), the restricted user (P5.4, P5.5, P6.9) and the status shapes (R2, P3).

## Facts read for this spec

- **T1.** The chart `3.10.0` takes its CRDs from two dependencies, both under the value `crds.install`. The subchart `crds` holds the groups `kyverno.io`, `reports.kyverno.io` and `wgpolicyk8s.io`. The subchart `kyverno-api` `0.0.1-alpha.5`, from `https://kyverno.github.io/api`, holds `policies.kyverno.io` (`K20 charts/kyverno/Chart.yaml:47-61`).
- **T2.** The classic CRDs of the published chart are the same as `K20 config/crds/kyverno/`. Its two image CRDs lack the field `autogen.podControllers.enabled`, which the K20 source adds (SPEC-0001, R1). Their versions are the same. Read from the published chart file.
- **T3.** No CRD of the chart has a `conversion` stanza. So the API server serves every version without Kyverno.
- **T4.** The CRDs of `ClusterPolicy` and `Policy` are about 1.4 MB each. A client-side apply writes them into an annotation, which the API server limits to 256 KiB. So the CRDs need a server-side apply.
- **T5.** Freelens reads the accessible namespaces of a cluster from `Cluster.accessibleNamespaces`, saved in `lens-cluster-store.json` under the id of the cluster. A kubeconfig sync never sets them. The Cluster Settings editor "Accessible Namespaces" writes them (`FL packages/core/src/common/cluster/cluster.ts:170-171, 187`, `FL packages/core/src/main/cluster/manager.ts:185-192`, `FL packages/core/src/renderer/components/cluster-settings/accessible-namespaces.tsx:33-44`).
- **T6.** The integration helpers call `kubectl --context kind-<name>` without `--kubeconfig`, and `TEST_KIND_CLUSTER_NAME` defaults to `kind` (`integration/__tests__/extension-helpers.ts:34, 118, 650-651`).

## Scope

Included:

- The definitions tier: a kind cluster, its scripts and its commands.
- The restricted user of both tiers, with a kubeconfig of its own.
- The fixtures of the definitions tier: where they live, what they hold and how their status is written.
- The changes to the integration helpers and to CI that the views need.
- The job of CI for the tier of the real project.
- The documents: `docs/development/TESTING.md`, new, and `AGENTS.md`, its "Safety rules", "Common Commands" and "Architecture".

Excluded:

- The fixtures of each view. Each spec of a view brings its own, under the rules below.
- A script that captures fixtures from the real project. The first fixtures are written from the facts of SPEC-0001. A capture script comes with the first view whose states SPEC-0001 does not record.
- The demo cluster and `pnpm demo:up`. They come with the pass before the milestone review.
- The 5,000 reports of spike S2. They belong to the spec of the overview.

## Design

### The two tiers

| Tier             | Command                           | Cluster               | Admin kubeconfig                      |
| ---------------- | --------------------------------- | --------------------- | ------------------------------------- |
| Definitions only | `pnpm e2e:cluster:up:definitions` | `kyverno-definitions` | `.e2e/kyverno-definitions.kubeconfig` |
| The real project | `pnpm e2e:cluster:up`             | `kyverno`             | `.e2e/kubeconfig`                     |

- The admin context of each cluster is `kind-<cluster>`.
- Both clusters can run on one machine, because their names differ.
- `scripts/e2e/common.sh` takes the cluster as a parameter instead of the fixed `kyverno`. Its marker check and its `kube` helper stay the same.
- `pnpm e2e:cluster:down` deletes `kyverno`. With `--definitions`, it deletes `kyverno-definitions`. Either way it deletes the kubeconfigs of that cluster, and nothing else.

### The definitions tier

`scripts/e2e/cluster-up-definitions.sh` does these steps. Run again, it resumes:

1. It creates the kind cluster at the pinned Kubernetes, with the marker ConfigMap.
2. It renders the published chart at the pinned `kyverno` version with `helm template` and `crds.install=true`. It keeps the objects of kind `CustomResourceDefinition` only (T1).
3. It applies them with `kubectl apply --server-side` (T4).
4. It checks that the cluster serves every kind of R6.1 to R6.3, with each version that R1 records.
5. It applies `integration/environment/`: the namespaces, the restricted user and its roles.
6. It writes the kubeconfig of the restricted user (below).

No Kyverno controller, webhook or Deployment runs there (T3). The image kinds use the schemas of the published chart, which lack one field of the K20 source (T2). That field is not read by any view of `M1`.

### The restricted user

Both tiers have the same user, from `integration/environment/`:

- The namespaces `team-a`, `team-b` and `team-c`. The user can read the first two. `team-c` holds objects that the user must not see.
- A ServiceAccount `restricted-reader` in `team-a`.
- A ClusterRole `kyverno-test:view`. It holds the rules of the chart's view roles for the namespaced kinds (R6.8 to R6.10): `policies` in `kyverno.io`, every namespaced kind of `policies.kyverno.io` including its `policyexceptions`, and `policyreports`. It leaves out the `kyverno.io` `policyexceptions`, as the chart does (R6.12, P5.2).
- A RoleBinding of `view` and one of `kyverno-test:view` in `team-a` and in `team-b`.
- No access at the cluster scope. So the user cannot list CRDs or the cluster-scoped kinds (P5.5).

On the real tier, the chart's roles already reach `view`, and the extra role changes nothing. `cluster-up.sh` applies `integration/environment/` too. `probe-reader` of `examples/environment/` stays for the probes of SPEC-0001.

The script writes `.e2e/<cluster>-restricted.kubeconfig`, with file mode `0600`. Its context is `kind-<cluster>-restricted`, with `team-a` as its namespace. The token comes from `kubectl create token` and lasts 24 hours. Each run of the up script writes a new token, so a resumed cluster never keeps an expired one. The script never prints the token.

### Fixtures

- The fixtures of a view live in `integration/fixtures/<view>/`, as YAML with the status separate from the object.
- A session applies the object, then writes the status through the `status` subresource, because no controller writes it (R1.10). It deletes its objects at the end.
- A status holds only what Kyverno writes in that state, each field from a fact of SPEC-0001 or from a capture. A comment on the fixture names the fact.
- Each view places at least one object in `team-c`, so that a session proves that the restricted user does not see it.
- A value that the schema rejects is tested at the unit layer, never in a fixture.
- Every name is synthetic. No fixture holds data read from a real cluster.

### The integration helpers

`integration/__tests__/extension-helpers.ts` changes:

- Every kubectl call passes `--kubeconfig` and `--context`. The kubeconfig comes from `TEST_KUBECONFIG`, which defaults to `.e2e/<cluster>.kubeconfig` of the checkout (T6).
- `TEST_KIND_CLUSTER_NAME` defaults to `kyverno-definitions`.
- The restricted cluster is found in the catalog as `kind-<name>-restricted`, next to `kind-<name>`.
- A session sets the accessible namespaces of the restricted cluster to `team-a` and `team-b`. It sets them in the Cluster Settings editor from the root frame, before it opens the cluster (T5). If that editor cannot be driven, the workflow seeds `lens-cluster-store.json` instead. In that case the seed finds the cluster id in the catalog of the first start.
- A helper applies a fixture and writes its status. Another one removes it.
- A helper records the count and the `resourceVersion` of the objects of a kind, and another one compares two records.

Run locally, the sessions change the profile `FreelensDev` of the developer: its cluster settings and its kubeconfig syncs. `TESTING.md` and `AGENTS.md` say so, as they already do for the kubeconfig syncs.

### CI

- `integration-tests.yaml` replaces its own kind cluster with `pnpm e2e:cluster:up:definitions`. Its own pins of kind and Kubernetes go, because `scripts/e2e/versions.yaml` holds them. It seeds the profile with the admin and the restricted kubeconfig.
- A new job, `kyverno tests`, runs `pnpm e2e:cluster:up` and the sessions of the real project with `TEST_KIND_CLUSTER_NAME=kyverno`. It is not a required check.
- No job uploads a kubeconfig, a token or the seeded profile as an artifact.

The jobs run as the table "What runs when" of the kit says:

| Suite                 | On a pull request                                                                                                                                     | On `main` | Every night |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------- |
| The installation      | Always                                                                                                                                                | Always    |             |
| The views             | The suites that the changed files reach                                                                                                               | All       | All         |
| With the real project | When the change touches `scripts/e2e/`, `examples/environment/`, `integration/environment/`, `src/main/`, `src/common/`, the toolchain or such a test | All       | All         |

The implementation maps each suite of the views to the paths it reaches, in the workflow.

### Safety

Every script works only on the kind cluster it created, through its own kubeconfig and context. It checks the marker before it acts. Down deletes that cluster and its kubeconfigs, and nothing else. No script reads the current context or the kubeconfig of the developer. The restricted token stays on the machine, in a file only the developer can read, and expires.

## Tests

- `scripts/e2e/cluster-up-definitions.sh` ends with its own checks. Every kind is served. The restricted user can list `policies` in `team-a` and in `team-b`. It cannot list them in `team-c`, and cannot list `clusterpolicies` or CRDs. Each check is seen failing once, with the broken line printed.
- `check_identity` refuses a cluster without the marker. Seen failing once on a kind cluster that the scripts did not create.
- `integration/__tests__/environment.tests.ts`:
  - As the admin, the session opens the definitions cluster in Freelens.
  - As the restricted user, it opens the restricted cluster. The namespace filter offers `team-a` and `team-b` only.
  - Neither process logs an error. The session leaves out the Chromium errors for the `403` answers of the restricted cluster, each one by its status and URL.
- The CI jobs run green on a branch before the diff is reviewed.

## Notes and deviations

- 2026-12-15, decision of the maintainer: the sessions of the views run on the definitions tier.
- 2026-12-15, decision of the maintainer: every test runs on the local kind clusters. A check on a real cluster is the last step of the roadmap. The roadmap records it in the pull request of SPEC-0002.
- 2026-12-15, decision of the agent: the definitions tier is a second cluster, `kyverno-definitions`, so that it does not replace the cluster of the real project.
- 2026-12-15, decision of the agent: the image kinds of the definitions tier use the schemas of the published chart (T2).
