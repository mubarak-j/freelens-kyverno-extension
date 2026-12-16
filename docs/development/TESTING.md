# Testing

This document holds the test layers, the commands and the fixtures of the Freelens extension for Kyverno. The rules that do not depend on the extension are in `docs/testing.md` of the Freelens extension kit `v0.1.9`. [SPEC-0003](../specs/SPEC-0003-test-environment.md) holds the decisions behind this document. If a spec changes one of them, its pull request updates this document.

Every test runs on a local kind cluster that the scripts of this repository create. No test reads a real cluster. A read-only check on a real cluster is the last step of the roadmap.

## Layers

| Layer                   | Command                 | Runs on                                            |
| ----------------------- | ----------------------- | -------------------------------------------------- |
| Unit                    | `pnpm test:unit`        | Vitest, with the stub of `@freelensapp/extensions` |
| Integration in Freelens | `pnpm test:integration` | Freelens dev over CDP, and a test cluster          |
| With the real project   | `pnpm test:integration` | Freelens dev over CDP, and the cluster `kyverno`   |

## The two tiers

| Tier             | Command                           | Cluster               | Admin kubeconfig                      |
| ---------------- | --------------------------------- | --------------------- | ------------------------------------- |
| Definitions only | `pnpm e2e:cluster:up:definitions` | `kyverno-definitions` | `.e2e/kyverno-definitions.kubeconfig` |
| The real project | `pnpm e2e:cluster:up`             | `kyverno`             | `.e2e/kubeconfig`                     |

- The definitions tier holds the CRDs of the published Kyverno chart, and no controller. It takes about a minute to create. The sessions of the views run there.
- The tier of the real project runs Kyverno 1.19.2 with the objects of `examples/environment/`, then upgrades to Kyverno 1.20.0. It takes about 17 minutes to create. With `--no-upgrade`, it stays on 1.19.2.
- `pnpm e2e:cluster:down` deletes `kyverno`. With `--definitions`, it deletes `kyverno-definitions`. It deletes the kubeconfigs of that cluster, and nothing else.
- The context of each cluster is `kind-<cluster>`. Every command names the kubeconfig and the context.
- Run again, an up script resumes.

## The restricted user

Both tiers have the user `restricted-reader` of `integration/environment/`. It can read the namespaces `team-a` and `team-b`, with the view rules of the Kyverno chart for the namespaced kinds. It cannot read `team-c`, nor anything at the cluster scope.

- Its kubeconfig is `.e2e/<cluster>-restricted.kubeconfig`, with the context `kind-<cluster>-restricted` and the namespace `team-a`.
- Its token lasts 24 hours. Each run of an up script writes a new one.
- The up scripts check its access with real list requests, never with an access review. An access review overstates the access to a cluster-scoped kind, also through the namespace of the context.

## Fixtures

- The fixtures of a view live in `integration/fixtures/<view>/`.
- An object is `<name>.yaml`. A status is `<name>.status.yaml`, with a top-level `status`. An object without status has no such file.
- `applyFixture` of the helpers applies the object, then writes its status through the `status` subresource. It returns the `resourceVersion` of its last write. `removeFixture` deletes it.
- A status holds only what Kyverno writes in that state. A comment names the fact of SPEC-0001 it rests on.
- Each view places at least one object in `team-c`, which the restricted user must not see.
- Every name is synthetic.

`recordObjects` and `changedObjects` of the helpers prove that a session wrote nothing: the session records the objects of a kind before and after, and passes its own write versions.

## Running the integration tests locally

1. Run `pnpm e2e:cluster:up:definitions`.
2. Start Freelens dev from a freelensapp/freelens checkout with `pnpm dev`.
3. In Preferences > Kubernetes > Kubeconfig Syncs of Freelens dev, add `.e2e/kyverno-definitions.kubeconfig` and `.e2e/kyverno-definitions-restricted.kubeconfig`.
4. Run `pnpm build`, then `pnpm test:integration`.

The tests change the profile `FreelensDev`. They install this checkout in place, and they set the accessible namespaces of the restricted cluster in its settings.

## CI

`integration-tests.yaml` runs a matrix of the Freelens release and the tier. Its job `scope` chooses the tiers:

| Tier                  | On a pull request                                                                                              | On `main`, every night, on dispatch |
| --------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `kyverno-definitions` | Always                                                                                                         | Always                              |
| `kyverno`             | If the change touches the environment, `src/main/`, `src/common/`, the toolchain or a test of the real project | Always                              |

The job of the real project is not a required check. No job uploads a kubeconfig, a token or the profile of Freelens dev.
