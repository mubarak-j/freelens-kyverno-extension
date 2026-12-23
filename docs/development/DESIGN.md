# Design

This document holds the design decisions of the Freelens extension for Kyverno: the navigation, the states and their colors, and the known trade-offs. If a pull request changes one of them, it updates this document. The states themselves are defined in `ARCHITECTURE.md`, "Status model".

## Journeys

The views follow the two users of the roadmap goal:

- A cluster admin audits the policies and their failures, and reads the compliance of the cluster.
- An application developer finds why a resource fails a policy, or why Kyverno blocked a deploy.

## Navigation

- One root entry, "Kyverno", with an original monochrome icon. It opens the page `kyverno`, the overview.
- Its children are text only: "Overview", which opens the same page as the root, then "Cluster Policies", "Policies", "Policy Exceptions", "Image Validating Policies", "Policy Reports" and "Blocked Requests".
- A cluster-scoped kind and its namespaced twin share one page, for the `policies.kyverno.io` kinds and for the reports. The cluster-scoped objects come first, with the label `Cluster` in the Namespace column. A namespace filter narrows only the namespaced objects, because a cluster-scoped policy applies in every namespace. The header counts the rows of both kinds.
- Each child opens a page of its own, `clusterpolicies` and `policies`. The host shows the children as tabs on their pages.
- If more kinds arrive, the children go into a few groups of the domain, such as policies and reports.

## Policy section

The details of a Pod, Deployment, StatefulSet, DaemonSet, ReplicaSet, Job and CronJob get a section "Policy", after the details of the host and before the events. It shows the report of that resource: a link to the report, the summary and the results. Kyverno names the report after the UID of the resource. With autogen on, a Deployment, its ReplicaSet and its Pods each have a report of their own, and each section shows its own.

- If no report exists, the section says that no Kyverno policy reported a result for the resource.
- If the user cannot list the reports in the namespace, the section names the permission.
- If the cluster does not serve `wgpolicyk8s.io/v1alpha2`, the section is hidden, because Kyverno is not installed.

## Overview

The page `kyverno` shows the compliance of the namespaces that the filter selects, as `ARCHITECTURE.md`, "Compliance rate", defines it. A line under the title explains the formula.

- Seven figures: the rate, the five counts and the resources with at least one `fail` or `warn` result.
- The policies and the namespaces, each in a table with its rate and four counts, the most failures first. The cluster-scoped resources have the row `Cluster`.
- The five newest blocked requests, and a link to the page Blocked Requests.
- If the user cannot list a kind, a line names it, as on the list pages.

## Blocked requests

The page Blocked Requests lists the events that mark a blocked request, as `ARCHITECTURE.md` defines them. The rows come from the event store of the host, filtered. The newest request comes first. A line above the list says that the events are recent only, and that a cluster-scoped policy records its event in `default`.

- The Result column uses the marks of the report results. A note in another form shows `Unknown`, and its full text as the message.
- The resource has no link, because it does not exist. The policy has a link, and its kind in a dimmed text.
- The Namespace column shows the namespace of the resource, not of the event.
- An event whose policy is a loaded image validating policy without the action `Deny` is left out, because Kyverno admitted that request. The page and the overview load the image policy stores for this.

## Status

The classifiers are pure functions with unit tests. Each state maps to one token of the theme.

### Classic policies

| State          | Token               | Meaning                                                            |
| -------------- | ------------------- | ------------------------------------------------------------------ |
| `Ready`        | `--colorOk`         | `Ready=True`, on a cluster not detected as Kyverno 1.20            |
| `Not ready`    | `--colorError`      | `Ready=False`, on a cluster not detected as Kyverno 1.20           |
| `Not enforced` | `--colorTerminated` | The cluster is Kyverno 1.20 or later, which runs no classic policy |
| `Unknown`      | `--colorVague`      | No `Ready` condition, or a value outside the set                   |

`Not enforced` uses the token of a stopped object. The policy exists and does nothing, which is not a failure of the policy.

### Image policies

| State       | Token          | Meaning                                                                                |
| ----------- | -------------- | -------------------------------------------------------------------------------------- |
| `Ready`     | `--colorOk`    | `conditionStatus.ready` is `true`, with `WebhookConfigured` present if admission is on |
| `Not ready` | `--colorError` | `conditionStatus.ready` is `false`                                                     |
| `Unknown`   | `--colorVague` | No `ready` value, or admission on without `WebhookConfigured`                          |

### Report results

| State     | Token               | Meaning                                      |
| --------- | ------------------- | -------------------------------------------- |
| `Pass`    | `--colorOk`         | `result: pass`                               |
| `Fail`    | `--colorError`      | `result: fail`                               |
| `Warn`    | `--colorWarning`    | `result: warn`, a failure that is not scored |
| `Error`   | `--colorError`      | `result: error`, Kyverno could not evaluate  |
| `Skip`    | `--colorTerminated` | `result: skip`, the policy did not apply     |
| `Unknown` | `--colorVague`      | No `result`, or a value outside the set      |

`Fail` and `Error` share a token, and the word tells them apart. `Skip` uses the token of a stopped object, because nothing failed.

## Deprecated forms

Kyverno deprecates every version of `ClusterPolicy`, `Policy` and the `kyverno.io` `PolicyException`. Their pages and details show a label that says so. The classic pages also show one line: "Kyverno 1.20 and later do not enforce classic policies, and reject new or changed ones."

The Policy Exceptions page shows the line "Kyverno 1.20 and later do not apply these exceptions, and reject new or changed ones." Its header title is "Policy Exceptions (kyverno.io)", because `policies.kyverno.io` has a kind of the same name.

## Restricted access

A refusal is never shown as an empty list. If a page lists two kinds, each kind is probed on its own. The page lists the kinds that the user can read, and a line names each other kind. If the user can read neither, each kind gets its message. If the user cannot list a kind, the view names the kind and the permission it takes. The store of the host shows a denied list as an empty one. So each page probes its access with a list request of its own. The view decides from the status code of that answer. It never decides from a rules review or from the text of an error.

## Known trade-offs

- The details item of a classic policy shows the message of the `Ready` condition. For a user who can read the CRD, the generic item of the host shows the same message, and the extension cannot hide that item. For a restricted user, the host shows the message only on hover. So the item shows it in full for everyone.
- A stale list is left to the host. What the host shows after a watch fails is not traced, and the extension adds nothing.
- The Policy Reports page shows its `openreports.io` notice only if the user can list a report of that group. A user without that permission sees no notice.
- The check of the `openreports.io` group sends two list requests. On a cluster without that group, both answer `404`, and Chromium logs each one as a console error.
- The namespace filter of the host decides which events the page loads. It filters by the namespace of the event, while the Namespace column shows the namespace of the resource. So a filter without `default` hides the blocked requests of cluster-scoped policies, also for a resource in a selected namespace. The line above the list names `default`.
- The Policy section reads the report once, when the details open. A result that Kyverno writes later shows after the details open again. One request per open costs less than a watch of every report in the namespace.
- The overview leaves out the results of a resource that a controller owns. It reads the owners of Pods, ReplicaSets and Jobs only, the kinds that autogen makes a controller own. An owned object of another kind, or of a kind that the user cannot list, counts as top-level.
- The overview keeps the cluster-scoped reports under a namespace filter, as the Policy Reports page does.
- The overview loads every report, Pod, ReplicaSet and Job of the selected namespaces, and computes on each render. With 5,000 reports, it stays far under the limits of 3 seconds and 200 MB, so it has no paging. `TESTING.md` has the numbers.
