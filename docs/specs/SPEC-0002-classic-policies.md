# SPEC-0002: ClusterPolicy and Policy lists and details

- **Status:** Draft
- **Milestone:** `M1` (see [ROADMAP.md](../development/ROADMAP.md))
- **Reviewed project:** Kyverno `v1.20.0` (commit `f666af0`), and `v1.19.2` (commit `e63308f`) as the release before it
- **Freelens:** `v2.1.0` (commit `c4700f9`)
- **Dependencies:** [SPEC-0001](SPEC-0001-reconnaissance.md), and the spec of the test environment (roadmap `M1`, not written yet)
- **Approval:** Pending

## Goal

A cluster admin sees every `ClusterPolicy` and `Policy` of the cluster, with a state that is true on Kyverno 1.19 and 1.20. The admin opens a policy and sees its settings and its rules. A user who can read some namespaces only sees the policies of those namespaces, and the view says what the permissions hide.

## Upstream reference

These sources are a functional and domain reference only. Nothing is copied from them.

- The CRDs at `v1.20.0`: [kyverno.io_clusterpolicies.yaml](https://github.com/kyverno/kyverno/blob/v1.20.0/config/crds/kyverno/kyverno.io_clusterpolicies.yaml) and [kyverno.io_policies.yaml](https://github.com/kyverno/kyverno/blob/v1.20.0/config/crds/kyverno/kyverno.io_policies.yaml). The schemas are the same at `v1.19.2` (SPEC-0001, R1.7).
- The facts of SPEC-0001 about the kinds: R1.1 to R1.5, R1.38 to R1.49, and R2.1 to R2.38.
- The facts of SPEC-0001 about permissions and the host: R6, R7 and probe P6.
- The decisions of SPEC-0001 that this spec applies: A3, A5, A7 and the status model H1.

## Scope

Included:

- A list page and a details panel for `ClusterPolicy` and for `Policy`, at `kyverno.io/v1`.
- The root entry "Kyverno" in the cluster sidebar, with the children "Cluster Policies" and "Policies".
- The state of H1, the one-line notice of H1 and the deprecation label of A5.
- The restricted, partial, empty and not-installed states of both pages.
- `docs/development/DESIGN.md`, the design decisions of the extension. This is the first spec of a view, so it creates the file.

Excluded:

- `v2beta1` of both kinds. `v1` is the storage version, both releases serve it, and the kinds are frozen (R1.2, R1.3, R1.9). The two schemas differ, so a second model has a cost and no gain.
- The `kyverno.io` `PolicyException`, the image kinds and the reports. Each one has its own row in the roadmap.
- The report results of a policy and its compliance. They come with the report specs and the overview.
- Every write. The host's own menu of an object still offers Edit and Delete. The extension adds no menu item.

## Design

### Standard view, and why

Both kinds are Kubernetes resources that an admin scans and opens one at a time. A list with its details carries that task, so both views are standard. The task that a list cannot carry, the compliance of the cluster, belongs to the overview.

### Kinds, fields and models

Two models, `src/renderer/api/clusterpolicy/clusterpolicy-v1.ts` and `src/renderer/api/policy/policy-v1.ts`, as the "CRD KubeObject Pattern" of `AGENTS.md` describes. Their types are written from the `v1` schema of the CRDs at `v1.20.0`. The spec and the status are the same for both kinds, so the shared types go into `src/renderer/api/types.ts`.

The views read these fields:

| Field                                                         | Use                                                                             |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `spec.admission`, `spec.background`                           | Columns and details. The API server fills their defaults (R2.27)                |
| `spec.validationFailureAction`                                | The failure action of a rule without its own (R2.28, R2.29)                     |
| `spec.rules[].name`                                           | The rules table                                                                 |
| `spec.rules[].validate`, `mutate`, `generate`, `verifyImages` | The type of a rule: the field that is present (R2.31)                           |
| `spec.rules[].validate.failureAction`                         | The failure action of a validate rule (R2.29)                                   |
| `spec.rules[].match`                                          | The kinds of a rule, from `resources.kinds` and from each `any` and `all` entry |
| `status.conditions[]` of type `Ready`                         | The state and the message (R2.5, R2.6)                                          |
| `status.autogen.rules[].name`                                 | The generated rules section (R2.33, R2.38)                                      |

The lowercase values `audit` and `enforce` show as `Audit` and `Enforce` (R2.28). A value outside the enum shows as it is.

### Status

The classifier is a pure function in `src/renderer/status/classic-policy.ts`. It takes a policy and the 1.20 flag, and returns one of the four states of H1. The 1.20 flag says that the cluster is Kyverno 1.20 or later. A second pure function computes it. If any of the given policies has `Ready=False` with the reason `Unsupported`, the flag is true (A7, R2.26).

- The list page passes the items of its own store.
- The details panel passes the object and the loaded items of the store of its kind. If the store has no items yet, it passes only the object.
- The extension reads no version of Kyverno from a Deployment or an image tag (A7).

Each state maps to a token of the theme, as `DESIGN.md` records:

| State          | Token               |
| -------------- | ------------------- |
| `Ready`        | `--colorOk`         |
| `Not ready`    | `--colorError`      |
| `Not enforced` | `--colorTerminated` |
| `Unknown`      | `--colorVague`      |

### Extension points

- `clusterPageMenus`: the root entry "Kyverno", with an original monochrome icon, and the two children. The root opens the page `kyverno`, which shows the Cluster Policies list until the overview exists.
- `clusterPages`: `kyverno` and `kyverno-policies`, each in the page error boundary.
- `kubeObjectDetailItems`: one item per model, built with `detailsFor`, priority `10`, in the details error boundary.
- `customResources`: both models. The two kinds then leave the Custom Resources tree while the extension is enabled (R7.12).

### List pages

Each page is a `KubeObjectListLayout` over the store of its model. Above the list, one line holds the deprecation label and the notice of H1: "Kyverno 1.20 and later do not enforce classic policies, and reject new or changed ones."

| Column     | Content                                                                                |
| ---------- | -------------------------------------------------------------------------------------- |
| Name       | `metadata.name`                                                                        |
| Namespace  | `metadata.namespace`, on the Policies page only                                        |
| Action     | `Enforce`, `Audit` or `Mixed`, over the validate rules. Without a validate rule, `N/A` |
| Background | `Yes` or `No`                                                                          |
| Admission  | `Yes` or `No`                                                                          |
| Rules      | The number of `spec.rules`                                                             |
| State      | The word of H1, with the mark of its token                                             |
| Message    | The message of the `Ready` condition, truncated, with its tooltip. `N/A` without one   |
| Age        | `metadata.creationTimestamp`, through the component of the host                        |

The rules count reads `spec.rules`, not `status.rulecount`. On 1.20.0 the status keeps old counts or none (R2.21, R2.22).

### Details panel

The host already shows the metadata, then its generic item, then the events (P6.12). For a user who can read the CRD, the generic item shows the printer columns and the `Ready` condition (R7.9). The extension item comes below it, at priority `10` (R7.23, R7.24), with these parts:

1. The state of H1 and the message of the `Ready` condition. For a restricted user, the host shows this message only on hover (P6.6), so the item shows it in full. For any other user it repeats a value of the generic item, which the extension cannot hide (R7.13). `DESIGN.md` declares this as a deviation.
2. The API, `kyverno.io/v1`, with the deprecation label (A5).
3. The settings: the failure action of the policy, background and admission.
4. The rules table, a nested table of the host: Name, Type, Failure action and Kinds. A rule without a validate part shows `N/A` as its failure action.
5. The generated rules: the names in `status.autogen.rules`. An empty list hides the section.

### States that are not the happy one

| State         | What the page does                                                                                                                                                                                                      |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading       | The list layout of the host keeps its layout while the store loads                                                                                                                                                      |
| Empty         | The empty state of the host. The notice of H1 stays                                                                                                                                                                     |
| Not installed | If `getStore()` throws after the host loads the CRDs, the page says that the Kyverno definitions are not in the cluster. The page is an `observer`. So if the API appears later, the page renders again (R7.29)         |
| Restricted    | If the store reports a failed load (R7.43, R7.47), the page says that the user cannot list the kind, and names the permission: `list` on `clusterpolicies.kyverno.io` at the cluster scope, or on `policies.kyverno.io` |
| Partial       | If the list fails in some namespaces only, the page keeps the policies it read and names the namespaces where the list failed (R7.45)                                                                                   |
| Failed        | A render error goes to the error boundary of the page                                                                                                                                                                   |

The page decides from the state of the store, never from the text of an error. The host's rules review is never the source of the restricted state (A3, R6.22).

The host passes the restricted user's namespaces to the store (R7.38, R7.39). Whether the layout of the host gives a per-namespace failure to the page is not traced. If it does not, the partial state names no namespace, and the warning icon of the host carries the failures (R7.46). The implementation records which one holds under "Notes and deviations".

### Design conformance

The views follow `DESIGN.md` and the design rules of the kit, in a dark and in a light theme. The deviation of the details item is declared above and in `DESIGN.md`.

### Safety

The extension reads `clusterpolicies` and `policies` in `kyverno.io` through the stores of the host, with `get`, `list` and `watch`. It reads no Secret, no endpoint of Kyverno and no service proxy (A3). It writes nothing. The integration session proves this: it records the `resourceVersion` of every fixture before and after it drives the views, and fails on a change.

## Tests

All tests run on local kind clusters that the scripts of this repository create. No test reads a real cluster.

- Unit: `src/renderer/status/classic-policy.test.ts`:
  - each state of H1, from objects with `Ready=True`, `Ready=False` with `Failed`, `Ready=False` with `Unsupported`, no status, and an unknown status value
  - the 1.20 flag: true with one `Unsupported` policy among others, false with none, false for an empty list.
- Unit: `src/renderer/api/classic-policy-fields.test.ts`:
  - the type of a rule, one case per type
  - the failure action of a rule: its own, the fallback of the policy, the lowercase forms, and `N/A` without a validate part
  - the Action column: `Enforce`, `Audit`, `Mixed` and `N/A`
  - the kinds of a rule, from `resources`, `any` and `all`.
- Unit: the list pages and the details items render on the stub, with a policy in each state, and with a store that reports a failed load.
- In Freelens, on the definitions tier with static fixtures: `integration/__tests__/classic-policies.tests.ts`.
  - The admin user sees every fixture in its list, with the state and the message of its status.
  - A fixture with `Unsupported` turns every policy of its kind to `Not enforced`.
  - The details of a fixture show the rules table, and the generated rules section only when the status has them.
  - The restricted user of the test environment sees the restricted state on Cluster Policies and the policies of its namespaces on Policies.
  - The `resourceVersion` of every fixture is the same after the session.
  - Neither process logs an error.
- With the real project, on the kind cluster `kyverno`, at Kyverno 1.19.2 and then 1.20.0: the state and the message of each classic policy of `examples/environment/` match the `READY` and `MESSAGE` columns of `kubectl get` for the same policy, read with the context `kind-kyverno`. At 1.20.0, every policy is `Not enforced`.
- Manual verification: none beyond the checks of the pull request, in a dark and in a light theme. A check on a real cluster is the last step of the roadmap, not part of this spec.

## Notes and deviations

- 2026-12-15, decision of the maintainer: the integration sessions run on the definitions tier, so this spec depends on the spec of the test environment.
- 2026-12-15, decision of the maintainer: the sidebar has a root entry "Kyverno" with the children "Cluster Policies" and "Policies".
- 2026-12-15, decision of the maintainer: the details show the state, the settings and the rules table, and the generated rules when present.
- 2026-12-15, decision of the maintainer: every test runs on the local kind clusters. A check on a real cluster is the last step of the roadmap.
- 2026-12-15, decision of the agent: the extension models `v1` only, as the Scope section explains.
