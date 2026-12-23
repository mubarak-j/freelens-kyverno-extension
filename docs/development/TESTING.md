# Testing

This document holds the test layers, the commands and the fixtures of the Freelens extension for Kyverno. If a pull request changes one of them, it updates this document.

Every test runs on a local kind cluster that the scripts of this repository create. No test reads a real cluster. A read-only check on a real cluster happens only before `1.0.0`, on a cluster that the maintainer names and authorizes.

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

- The definitions tier holds the CRDs of the published Kyverno chart, and no controller. It takes about a minute to create. The sessions of the views run there. The classic CRDs are about 1.4 MB, so the script applies them server-side.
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
- A status holds only what Kyverno writes in that state. A comment says which Kyverno release writes it.
- Each view places at least one object in `team-c`, which the restricted user must not see.
- Every name is synthetic.

`recordObjects` and `changedObjects` of the helpers prove that a session wrote nothing: the session records the objects of a kind before and after, and passes its own write versions.

## Live testing a feature

1. Run `pnpm e2e:cluster:up`, so a real Kyverno runs with the objects of `examples/environment/`. Add synthetic objects of the new kind there.
2. Start Freelens dev from a freelensapp/freelens checkout with `pnpm dev`, and add `.e2e/kubeconfig` in its Kubeconfig Syncs.
3. Run `pnpm dev` in this repository. Freelens reloads the extension after each build.
4. Check the views as the admin, and as the restricted user with `.e2e/kyverno-restricted.kubeconfig`.

Kubernetes keeps an event for one hour by default, so the blocked requests that `pnpm e2e:cluster:up` sends expire. These two requests make new ones on both releases. The first one gets its event in `probe-enforce`, and the second one in `default`:

```bash
kubectl --kubeconfig .e2e/kubeconfig --context kind-kyverno -n probe-enforce run ivp-blocked --image=docker.io/library/busybox:1.37 --labels=team=probe --restart=Never
kubectl --kubeconfig .e2e/kubeconfig --context kind-kyverno -n probe-enforce run ivp-latest --image=registry.k8s.io/pause:latest --labels=team=probe --restart=Never
```

Every new feature has unit tests for its logic. A new integration session is not required. Add one if a bug shows that a unit test cannot catch it.

## The overview at scale

`pnpm e2e:seed:reports` writes 5,000 synthetic `PolicyReport` objects to the cluster `kyverno`, in the namespaces `scale-01` to `scale-10`. Each report has four results, and one report in seven fails. `--count N` changes the number, and `--delete` deletes the namespaces.

On 2026-12-23, the agent measured `0.2.0` in the official Freelens 2.2.0 on macOS, with a fresh profile and all namespaces selected. Each run started the app cold and opened the overview from the Nodes page:

| Reports                  | First load    | Extra JS heap |
| ------------------------ | ------------- | ------------- |
| 45, the environment only | 55 to 126 ms  | 1 to 1.5 MB   |
| 5,045, with the seed     | 425 to 783 ms | 12 to 12.5 MB |

The first load is the time from the click on Overview to the first figure. The figures did not change after it. The memory of all the processes of the app moved by up to 90 MB between runs without a change in the data, so the JS heap after garbage collection is the measure.

A Vitest timing on Node 24 gave the cost of one render with 5,000 reports of four results. `getCompliance` took 6 ms when no resource was owned. The owner lookup over 7,500 Pods, ReplicaSets and Jobs took 0.7 ms.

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
