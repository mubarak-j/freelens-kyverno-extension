# SPEC-0002: ClusterPolicy and Policy lists and details

- **Status:** Verified
- **Milestone:** `M1` (see [ROADMAP.md](../development/ROADMAP.md))
- **Reviewed project:** Kyverno `v1.20.0` (commit `f666af0`), and `v1.19.2` (commit `e63308f`) as the release before it
- **Freelens:** `v2.2.0` (commit `29ebe74`)
- **Dependencies:** [SPEC-0001](SPEC-0001-reconnaissance.md), and [SPEC-0003](SPEC-0003-test-environment.md), the test environment. The section "What this spec needs from the test environment" lists what it takes from that spec.
- **Approval:** the maintainer, 2026-12-22, the spec with the changes of that day for Freelens 2.2.0, and its three decisions for approval

## Goal

A cluster admin sees every `ClusterPolicy` and `Policy` of the cluster, with a state that is true on Kyverno 1.19 and 1.20. The admin opens a policy and sees its settings and its rules. A user who can read some namespaces only sees the policies of those namespaces. Each view says what the permissions hide.

## Upstream reference

These sources are a functional and domain reference only. Nothing is copied from them.

- The CRDs at `v1.20.0`: [kyverno.io_clusterpolicies.yaml](https://github.com/kyverno/kyverno/blob/v1.20.0/config/crds/kyverno/kyverno.io_clusterpolicies.yaml) and [kyverno.io_policies.yaml](https://github.com/kyverno/kyverno/blob/v1.20.0/config/crds/kyverno/kyverno.io_policies.yaml). The schemas are the same at `v1.19.2` (SPEC-0001, R1.7).
- The facts of SPEC-0001 about the kinds: R1.1 to R1.5, R1.38 to R1.49, and R2.1 to R2.38.
- The facts of SPEC-0001 about permissions and the host: R6, R7 and probe P6.
- The decisions of SPEC-0001 that this spec applies: A3, A5, A7 and the status model H1.
- Freelens `v2.2.0`, read for the facts F1 to F5 below.

## Facts read for this spec

Each fact was read in Freelens `v2.2.0`, `FL` as in SPEC-0001. The draft read Freelens `v2.1.0`, where F1 to F3 differed (see Notes and deviations).

- **F1.** `KubeObjectListLayout` subscribes its stores with an `onLoadFailure` callback that does nothing. It shows the `loadErrors` of its stores as a warning icon (`FL packages/core/src/renderer/components/kube-object-list-layout/kube-object-list-layout.tsx:110-135, 152-158`).
- **F2.** With that callback, a failed list returns no items. `loadAll` then sets `isLoaded` to `true` and `failedLoading` to `false`. So a page sees a denied list as an empty, loaded store, as P6.2 shows (`FL packages/core/src/common/k8s-api/kube-object.store.ts:299-375, 377-436`).
- **F2a.** The store keeps each failed list in its public `loadErrors`, as an `Error` with the rejection as its `cause` (`FL packages/core/src/common/k8s-api/kube-object.store.ts:193-211`). The message of the error names the API, not the namespace. So the store does not say which namespaces the user cannot read.
- **F3.** A failed request rejects in one of three shapes. A `GET` with the answer `403` rejects with the parsed body: the Kubernetes `Status`, with a public `code`. A body that is not JSON comes as text. Any other failure rejects with a `JsonApiErrorParsed`. Its public `code` is the code of the `Status`, or else the HTTP status. `Renderer.K8sApi.getStatusCode` reads the code from each shape, also from the `cause` of an `Error`. It returns `undefined` for a text answer, a request without an answer and an aborted request (`FL packages/utility-features/json-api/src/json-api.ts:227-302, 458-464`, `FL packages/core/src/extensions/common-api/k8s-api.ts:111`).
- **F4.** For each page, the host takes the first menu entry that targets it. If that entry has a parent, the page renders inside the tabs of its siblings (`FL packages/core/src/renderer/routes/extension-route-registrator.injectable.tsx:91-97`).
- **F5.** An extension can create a `KubeApi` with `autoRegister: false`. The host then does not register it, so it does not replace the API that the host builds for the kind (`FL packages/core/src/extensions/common-api/k8s-api.ts:84-97`).

## Scope

Included:

- A list page and a details panel for `ClusterPolicy` and for `Policy`, at `kyverno.io/v1`.
- The root entry "Kyverno" in the cluster sidebar, with the children "Cluster Policies" and "Policies".
- The state of H1, the one-line notice of H1 and the deprecation label of A5.
- The access probe of each page, and the states that are not the happy one.
- `docs/development/DESIGN.md`, the design decisions of the extension. This is the first spec of a view, so it creates the file.
- A row for each kind in the resource table of `README.md`.

Excluded:

- `v2beta1` of both kinds. `v1` is the storage version, both releases serve it, and the kinds are frozen (R1.2, R1.3, R1.9). The two schemas differ, so a second model has a cost and no gain.
- The `kyverno.io` `PolicyException`, the image kinds and the reports. Each one has its own row in the roadmap.
- The report results of a policy and its compliance. They come with the report specs and the overview.
- Every write. The host's own menu of an object still offers Edit and Delete. The extension adds no menu item.

## Design

### Standard view, and why

Both kinds are Kubernetes resources that an admin scans and opens one at a time. A list with its details carries that task, so both views are standard. The compliance of the cluster is a task that a list cannot carry, and it belongs to the overview.

### Kinds, fields and models

Two models, `src/renderer/api/clusterpolicy/clusterpolicy-v1.ts` and `src/renderer/api/policy/policy-v1.ts`, follow the "CRD KubeObject Pattern" of `AGENTS.md`. Their types are written from the `v1` schema of the CRDs at `v1.20.0`. The spec and the status are the same for both kinds, so the shared types go into `src/renderer/api/types.ts`. The per-object logic of both kinds is a set of pure functions in `src/renderer/api/classic-policy.ts`, which the `static` helpers of the models call.

The views read these fields:

| Field                                                                                    | Use                                                              |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `spec.admission`, `spec.background`                                                      | Columns and details. The API server fills their defaults (R2.27) |
| `spec.validationFailureAction`                                                           | The action of a validate rule without its own (R2.28, R2.29)     |
| `spec.validationFailureActionOverrides`                                                  | The overrides per namespace of the policy                        |
| `spec.rules[].name`                                                                      | The rules table                                                  |
| `spec.rules[].validate`, `mutate`, `generate`, `verifyImages`                            | The type of a rule: the field that is present (R2.31)            |
| `spec.rules[].validate.failureAction`                                                    | The action of a validate rule (R2.29)                            |
| `spec.rules[].validate.failureActionOverrides`                                           | The overrides per namespace of a validate rule                   |
| `spec.rules[].verifyImages[].failureAction`                                              | The action of each entry of a `verifyImages` rule                |
| `spec.rules[].match.resources.kinds`, `match.any[]` and `match.all[]` `.resources.kinds` | The kinds of a rule                                              |
| `status.conditions[]` of type `Ready`                                                    | The state and the message (R2.5, R2.6)                           |
| `status.autogen.rules[].name`                                                            | The generated rules section (R2.33, R2.38)                       |

These rules hold for the values:

- The lowercase `audit` and `enforce` show as `Audit` and `Enforce` (R2.28). A value outside the enum shows as it is.
- A rule without any of the four type fields has the type `Unknown`. The CRD does not enforce R2.31.
- A rule whose match names no kinds, such as a match on subjects only, shows `N/A` as its kinds.
- A `verifyImages` entry without its own `failureAction` shows `N/A`. Its fallback in Kyverno is not traced, so the extension does not guess one.

### Status

The classifier is a pure function in `src/renderer/api/classic-policy.ts`. It takes a policy and the 1.20 flag, and returns one of the four states of H1. The 1.20 flag says that the cluster is Kyverno 1.20 or later. A second pure function computes it. If any of the given policies has `Ready=False` with the reason `Unsupported`, the flag is true (A7, R2.26).

- The Cluster Policies page passes the items of its own store.
- The Policies page passes the items of its own store.
- The details panel passes the object and the loaded items of the store of its kind.
- The extension reads no version of Kyverno from a Deployment or an image tag (A7).

Each page reads its own kind only, which narrows A7. A7 takes any readable classic policy of either kind. If `kyverno-init` did not patch some objects of one kind, the narrowing changes their state (R2.25). Otherwise it changes nothing. The notice of H1 shows on both pages in every case, so the user still reads that 1.20 enforces nothing. The maintainer approved this deviation with this spec.

Each state maps to a token of the theme, as `DESIGN.md` records:

| State          | Token               |
| -------------- | ------------------- |
| `Ready`        | `--colorOk`         |
| `Not ready`    | `--colorError`      |
| `Not enforced` | `--colorTerminated` |
| `Unknown`      | `--colorVague`      |

### Extension points

- `clusterPages`: three pages, each in the page error boundary.
  - `kyverno` renders the Cluster Policies list. When the overview exists, it takes this page.
  - `clusterpolicies` renders the Cluster Policies list.
  - `policies` renders the Policies list.
- `clusterPageMenus`: the root entry "Kyverno" targets `kyverno` and has an original monochrome icon. Its children "Cluster Policies" and "Policies" target `clusterpolicies` and `policies`. The root comes first in the array. So `kyverno` renders without tabs, and the two children render inside the tabs of their siblings (F4).
- `kubeObjectDetailItems`: one item per model, built with `detailsFor`, priority `10`, in the details error boundary.
- `customResources`: both models. The two kinds then leave the Custom Resources tree while the extension is enabled (R7.12).

### Access probe

The store of the host shows a denied list as an empty one (F2). Its `loadErrors` do not name the denied namespaces (F2a). So each page probes the access itself. When the page mounts, and when the selected namespaces change, it sends a list request with `limit: 1`. The request goes through a `KubeApi` of the model that the page creates with `autoRegister: false` (F5). So the probe works before the host registers the API of the kind. If the cluster does not serve the kind, the probe sees a `404`:

- the Cluster Policies page, one request at the cluster scope
- the Policies page, one request at the cluster scope in the case where the host lists the whole cluster (R7.39), and otherwise one request for each selected namespace.

The probe shows no data. The list stays the list of the host, which keeps it live. The page classifies each answer by its status code (F3):

| Answer            | Result                                                |
| ----------------- | ----------------------------------------------------- |
| Success           | Allowed                                               |
| `403`             | Denied                                                |
| `404`             | Not installed: the API server does not serve the kind |
| Any other failure | Failed, with the message of the `Status`              |
| Aborted           | Ignored. The page probes again on its next mount      |

The extension classifies the answer in one typed function, `src/renderer/api/access.ts`. If the signal of the probe is aborted, the function ignores the answer. Otherwise it reads the code with `Renderer.K8sApi.getStatusCode` (F3). If no code is found, the answer counts as Failed, never as Allowed or Denied. The function reads no private field of the host.

`AGENTS.md` says that the `KubeApi` subclass of a model is never instantiated. The probe is the one exception, and the implementation updates `AGENTS.md` to say so.

### List pages

Each page is a `KubeObjectListLayout` over the store of its model. Above the list, one line holds the deprecation label and the notice of H1. The notice reads: "Kyverno 1.20 and later do not enforce classic policies, and reject new or changed ones."

| Column     | Content                                                                                |
| ---------- | -------------------------------------------------------------------------------------- |
| Name       | `metadata.name`                                                                        |
| Namespace  | `metadata.namespace`, on the Policies page only                                        |
| Action     | `Enforce`, `Audit` or `Mixed`, over the validate rules. Without a validate rule, `N/A` |
| Background | `Yes` or `No`                                                                          |
| Admission  | `Yes` or `No`                                                                          |
| Rules      | The number of `spec.rules`                                                             |
| State      | The word of H1, with the mark of its token                                             |
| Message    | The message of the `Ready` condition, truncated, with its tooltip. Without one, `N/A`  |
| Age        | `metadata.creationTimestamp`, through the component of the host                        |

- If the policy or one of its validate rules has overrides per namespace, the Action cell adds "with overrides". The details list them.
- The Action column covers validate rules only. The details show the action of each `verifyImages` entry.
- The rules count reads `spec.rules`, not `status.rulecount`. On 1.20.0 the status keeps old counts or none (R2.21, R2.22).
- State and Message are the two status columns of the kit: the word to scan, then the message of the project.

### Details panel

The host already shows the metadata, then its generic item, then the events (P6.12). For a user who can read the CRD, the generic item shows the printer columns and the `Ready` condition (R7.9). The extension item comes below it, at priority `10` (R7.23, R7.24), with these parts:

1. The state of H1 and the message of the `Ready` condition.
   - For a restricted user, the host shows this message only on hover (P6.6), so the item shows it in full.
   - For any other user, it repeats a value of the generic item, which the extension cannot hide (R7.13). `DESIGN.md` declares this as a deviation.
2. The API, `kyverno.io/v1`, with the deprecation label (A5).
3. The settings: the action of the policy as the Action column reads it, its overrides per namespace, background and admission.
4. The rules table, a nested table of the host: Name, Type, Action and Kinds. The action of a validate rule shows its overrides too. A `verifyImages` rule shows the action of each entry. A rule of another type shows `N/A`.
5. The generated rules: the names in `status.autogen.rules`. An empty list hides the section. If the 1.20 flag is true, the section says that Kyverno 1.19 wrote these rules and no longer updates them (R2.38).

The details of a restricted user show the same parts. The user opens only the policies that the list shows.

### States that are not the happy one

| State         | What the page does                                                                                                                                                |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading       | The list layout of the host keeps its layout while the store loads and the probe waits                                                                            |
| Empty         | The empty state of the host. The notice of H1 stays                                                                                                               |
| Not installed | The probe answers `404`. The page says that the Kyverno definitions are not in the cluster. While the probe waits, the page is still loading, never not installed |
| Restricted    | The probe answers `403` everywhere. The page names the kind and the permission it takes, and shows no empty list as an absence                                    |
| Partial       | The Policies probe answers `403` in some namespaces only. The page keeps the policies it read, and names the denied namespaces                                    |
| Failed        | The probe fails for another reason. The page shows the message of the answer. A render error goes to the error boundary                                           |
| Stale         | Left to the list of the host. What it shows after a watch fails is not traced, and `DESIGN.md` declares this as a deviation                                       |

The permission that the Restricted state names is `list` on `clusterpolicies.kyverno.io` at the cluster scope, or `list` on `policies.kyverno.io` in a namespace. The host's rules review is never the source of a state (A3, R6.22). Each page is an `observer`. So if the host registers the API of the kind later, the page renders again (R7.29).

### Design conformance

The views follow `DESIGN.md` and the design rules of the kit. The pull request shows them in a dark theme, a light theme and one theme that is not a default. The deviations of the details item and of the Stale state are declared above and in `DESIGN.md`.

### Safety

The extension reads `clusterpolicies` and `policies` in `kyverno.io`, with `get`, `list` and `watch`, through the stores of the host and the probe. It reads no Secret, no endpoint of Kyverno and no service proxy (A3). It sends no request that creates an object, so it sends no access review. It writes nothing. The session proves this as the Tests section describes.

### What this spec needs from the test environment

- The CRDs of `ClusterPolicy` and `Policy` at `v1.20.0`, and no controller.
- Fixtures whose status the session writes through the `status` subresource (R1.10).
- A restricted user with `get`, `list` and `watch` on `policies` in `kyverno.io` in two namespaces, and none in a third namespace that holds fixtures too. SPEC-0003 defines it.
- The two namespaces as accessible namespaces of that user's cluster in Freelens (P6.9).
- A catalog entry for the restricted kubeconfig, next to the admin entry, that the session helpers can open.

## Tests

All tests run on local kind clusters that the scripts of this repository create. No test reads a real cluster.

Unit, `src/renderer/api/classic-policy.test.ts`:

- `classifies Ready=True as Ready`, `classifies Ready=False with Failed as Not ready`, `classifies Unsupported as Not enforced`, `classifies a policy without status as Unknown`, `classifies an unknown status value as Unknown`, `classifies Ready=True as Not enforced with the 1.20 flag`.
- `sets the 1.20 flag for one Unsupported policy among others`, `clears the 1.20 flag without an Unsupported policy`, `clears the 1.20 flag for an empty list`.
- `reads the type of each rule`, `reads Unknown for a rule without a type field`.
- `reads the action of a validate rule`, `falls back to the action of the policy`, `normalizes the lowercase actions`, `reads N/A for a rule without a validate part`, `reads the action of each image verification entry`.
- `summarizes Enforce, Audit, Mixed and N/A for the Action column`, `marks a policy with overrides`.
- `reads the kinds from resources, any and all`, `reads N/A for a match without kinds`.

Unit, `src/renderer/api/access.test.ts`:

- `classifies a success as Allowed`, `classifies a plain 403 Status as Denied`, `classifies a text answer as Failed`, `classifies 404 as Not installed`, `classifies another code as Failed`, `classifies an error without a Status as Failed`, `ignores an aborted answer`.

Unit, `src/renderer/pages/classic-policies.test.tsx` and `src/renderer/details/classic-policy-details.test.tsx`, on the stub:

- `shows the notice on an empty list`, `shows N/A for a policy without a message`, `shows the restricted state`, `shows the partial state with the denied namespaces`, `shows the not installed state`, `shows the failed state with its message`.
- `hides the generated rules section without generated rules`, `shows the action of the validate rules, as the list does`, `marks the generated rules as not updated on 1.20`.
- `keeps every cell to one line`, a test of the stylesheet.

In Freelens, on the definitions tier, `integration/__tests__/classic-policies.tests.ts`. The session runs in two phases. It records each of its own writes by the version in the answer of the server.

- Phase 1.19: fixtures with `Ready=True`, `Ready=False` with `Failed`, and no status. The admin user sees each one with the state and the message of its status.
- Phase 1.20: the session patches every fixture to `Ready=False` with `Unsupported`, except one that keeps `Ready=True`, as a failed patch leaves it (R2.25). Every policy of the page shows `Not enforced`.
- The details of a fixture show the rules table. Only the fixture with generated rules shows their section.
- The parts of a cell stand apart, read from their boxes.
- The restricted user sees the Restricted state on Cluster Policies, and the policies of its two namespaces on Policies.
- The session counts the objects of both kinds and reads the version of each, before and after it drives the views. Any change that is not its own write fails the session. A planted write by the session is seen failing once.
- Neither process logs an error. The session leaves out the Chromium errors for the `403` answers of the restricted user: the probe, and the list and watch of the host. Each one is left out by its status and URL.

With the real project, on the kind cluster `kyverno`, `integration/__tests__/classic-policies-kyverno.tests.ts`. It is a session in Freelens dev on that cluster, as the kit asks for domain correctness. It runs with `TEST_KIND_CLUSTER_NAME=kyverno`, in the job of the real project, not in the job of the definitions tier. For each classic policy of `examples/environment/`, it compares the State and Message cells with the `READY` and `MESSAGE` columns of `kubectl get`, context `kind-kyverno`.

- At 1.19.2, `READY` `True` shows as `Ready`, and `READY` `False` shows as `Not ready`. The messages are the same.
- At 1.20.0, every policy has `READY` `False` with the reason `Unsupported`, and shows as `Not enforced`. The messages are the same.

Manual verification: none beyond the checks of the pull request in the three themes. A check on a real cluster is the last step of the roadmap, not part of this spec.

## Notes and deviations

- 2026-12-15, decision of the maintainer: the integration sessions run on the definitions tier, so this spec depends on the spec of the test environment.
- 2026-12-15, decision of the maintainer: the sidebar has a root entry "Kyverno" with the children "Cluster Policies" and "Policies".
- 2026-12-15, decision of the maintainer: the details show the state, the settings and the rules table. Generated rules in the status show in the details too.
- 2026-12-15, decision of the maintainer: every test runs on the local kind clusters. A check on a real cluster is the last step of the roadmap.
- 2026-12-15, decision of the agent: the extension models `v1` only, as the Scope section explains.
- 2026-12-15, decision of the agent, approved by the maintainer on 2026-12-22: each page reads the 1.20 flag from its own kind, a narrowing of A7.
- 2026-12-15, decision of the agent, approved by the maintainer on 2026-12-22: each page probes its access with a list request of its own. The store shows a denied list as an empty one and does not name the denied namespaces (F2, F2a).
- 2026-12-15, decision of the agent, approved by the maintainer on 2026-12-22: the root entry and the child "Cluster Policies" open the same list until the overview exists. `DESIGN.md` declares this.
- 2026-12-22, decision of the maintainer: the extension requires Freelens 2.2.0 (roadmap, "Changes of scope"). The facts F1 to F5 were read again in `v2.2.0`. In `v2.1.0`, the list layout kept the errors in a private list. The code of a failure other than `403` was in a private field. The probe now reads the code with `getStatusCode`, from freelensapp/freelens#3372. F2a is new.
- 2026-12-15, decision of the agent: `AGENTS.md`, "Adding an API", step 8 asks for the CRD and a test object in `examples/`. The CRDs come from the official chart, never as a copy, and `examples/environment/` holds the synthetic objects. So this spec adds no CRD to `examples/`.
- 2026-12-22, decision of the maintainer: the models, the classifier and the access probe go into one pull request with the views. Without a page, the production pass of knip reports the models as unused files.
- 2026-12-22, decision of the agent: the views call the pure functions of `classic-policy.ts` with the object, and the models have no `static` helpers. A helper would only pass the object on.
- 2026-12-22, decision of the agent: until the host registers the API of a kind, a page shows the spinner of the host. In that time, only a `404` of the probe counts, and the page then shows Not installed. The Policies page needs the store to know which namespaces the host lists (R7.39).
- The maintainer approved the narrowing of A7. So the implementation updates `ARCHITECTURE.md`, which states A7 without the narrowing.
- 2026-12-23, fix after the review of the marketplace entry: the item Action of the details read `spec.validationFailureAction` alone. The CRD defaults that field to `Audit`. So a policy whose rules set `failureAction: Enforce` showed `Enforce` in the list and `Audit` in the details. The details now read the action as the Action column does.
