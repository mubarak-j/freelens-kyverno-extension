# Design

This document holds the design decisions of the Freelens extension for Kyverno. The rules that do not depend on the domain are in `docs/design.md` of the Freelens extension kit `v0.1.9`, and they bind every view. This document adds the status model, the navigation and the deviations of this extension. If a spec changes one of them, its pull request updates this document.

## Journeys

The views follow the two users of the roadmap goal:

- A cluster admin audits the policies and their failures, and reads the compliance of the cluster.
- An application developer finds why a resource fails a policy, or why Kyverno blocked a deploy.

## Navigation

- One root entry, "Kyverno", with an original monochrome icon. It opens the page `kyverno`.
- Its children are text only: "Cluster Policies" and "Policies" (SPEC-0002).
- The root opens the page `kyverno`. Until the overview exists, that page shows the Cluster Policies list. The overview then takes it.
- Each child opens a page of its own, `clusterpolicies` and `policies`. The host shows the children as tabs on their pages.
- If more kinds arrive, the children go into a few groups of the domain, such as policies and reports.

## Status

The classifiers are pure functions with unit tests. Each state maps to one token of the theme.

### Classic policies (SPEC-0001, H1, and SPEC-0002)

| State          | Token               | Meaning                                                            |
| -------------- | ------------------- | ------------------------------------------------------------------ |
| `Ready`        | `--colorOk`         | `Ready=True`, on a cluster not detected as Kyverno 1.20            |
| `Not ready`    | `--colorError`      | `Ready=False`, on a cluster not detected as Kyverno 1.20           |
| `Not enforced` | `--colorTerminated` | The cluster is Kyverno 1.20 or later, which runs no classic policy |
| `Unknown`      | `--colorVague`      | No `Ready` condition, or a value outside the set                   |

`Not enforced` uses the token of a stopped object. The policy exists and does nothing, which is not a failure of the policy.

## Deprecated forms

Kyverno deprecates every version of `ClusterPolicy`, `Policy` and the `kyverno.io` `PolicyException` (SPEC-0001, A5). Their pages and details show a label that says so. The classic pages also show one line: "Kyverno 1.20 and later do not enforce classic policies, and reject new or changed ones."

## Restricted access

A refusal is never shown as an empty list. If the user cannot list a kind, the view names the kind and the permission it takes. The store of the host shows a denied list as an empty one. So each page probes its access with a list request of its own (SPEC-0002). The view decides from the status code of that answer. It never decides from a rules review or from the text of an error (SPEC-0001, A3).

## Deviations from the kit

- The details item of a classic policy shows the message of the `Ready` condition. For a user who can read the CRD, the generic item of the host shows the same message, and the extension cannot hide that item. For a restricted user, the host shows the message only on hover. So the item shows it in full for everyone (SPEC-0002).
- The Stale state of the kit is left to the list of the host. What the host shows after a watch fails is not traced, and the extension adds nothing (SPEC-0002).
- The root entry and the child "Cluster Policies" open the same list until the overview exists. The kit asks for one entry per resource. The overview then takes the root page (SPEC-0002).
