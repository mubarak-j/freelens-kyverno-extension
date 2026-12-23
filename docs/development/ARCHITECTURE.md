# Architecture

This document says how the extension reaches the cluster, what runs in which process, and which decisions every view shares. It describes the state now. If a pull request changes one of these decisions, it updates this document.

## What runs in which process

The extension runs in the renderer process only. All data come from the Kubernetes API, so the main entry stays empty. The models, the stores and the views are renderer code. Code that both processes need goes into `src/common/`, which has none yet.

## How the extension reaches the cluster

The extension reads the cluster through the host. It opens no connection of its own. In order of preference, it uses these paths:

1. Watched stores of the Kubernetes API, one model class and one store per kind and version. The lists and the details read them. The overview loads and watches the report stores, the event store, and the stores of Pods, ReplicaSets and Jobs of the host for the owner lookup.
2. The event store of the host, shared with Freelens, for the blocked requests view. A blocked request is an event with the action `Resource Blocked` and a `reportingComponent` from a closed set: `kyverno-admission`, `kyverno-scan`, `kyverno-generate`, `kyverno-mutate`, `kyverno-cleanup`, `globalcontext-controller`, and `kyverno-init` at 1.20 only. The reason `PolicyViolation` alone does not mark one, because the background scan writes it too. The view sorts by `eventTime`. If a request matches a `Deny` policy, a failing `Audit` policy of the same request gets a blocked event too, even when the `Deny` policy passes and the request is admitted. So the views leave out an event whose policy is a loaded image validating policy without the action `Deny`. Known limit: the event of a `ValidatingPolicy`, or of a policy that the user cannot read, stays.
3. On-demand lists. The Policy section on workload details sends one list of `PolicyReport` in the namespace of the resource, with a field selector on the UID of the resource. If watching every report is too slow, the report views also use them.

If the API server denies a list, the list layout of the host shows an empty list with a warning icon. The page sees an empty, loaded store, so each page probes its access with a list request of its own (`src/renderer/api/access.ts`). If permissions hide data, the view says so. The state of a policy comes from the model of the extension, not from the host's columns.

The extension finds Kyverno 1.20 from the cluster itself. If any readable classic policy has the condition `Ready=False` with the reason `Unsupported`, the views treat the cluster as Kyverno 1.20 or later. The extension reads no version from a Deployment or an image tag. If no classic policy is readable, the version stays unknown, and the classic pages show their notice, which is true at every release.

Each page reads the 1.20 flag from the objects of its own kind. A details panel reads it from the loaded objects of its kind and from the object itself. If `kyverno-init` did not patch some objects of one kind, their state can differ between the two classic pages.

## What the extension never does

These limits hold for every view:

- It writes nothing to the cluster, until the maintainer approves a write feature.
- It shows no contents of a Secret that a policy or a report refers to.
- It reads no metrics or other endpoints of Kyverno, and no service proxy.
- It takes no `SelfSubjectRulesReview` as proof that a user can read a cluster-scoped kind. A view acts on the answer of the list itself.
- It parses no event message to find the resource or the policy. It reads `involvedObject` and `related`.

## Shared decisions

- **Typed contracts.** The types of each kind are written in this repository from the CRD schemas of the Kyverno releases that the test clusters run. The image kinds also follow the `kyverno/api` module. Nothing is copied or generated. Three values that are not plain fields get one tested parser each: the `policy` field and the `timestamp` of a report result, and the rule of a blocked request.
- **Deprecated forms.** The views show every version of `ClusterPolicy`, `Policy` and the `kyverno.io` `PolicyException` with a deprecation label. The extension never generates them.
- **Two kinds named `PolicyException`.** One is in `kyverno.io` and one is in `policies.kyverno.io`. Every view that shows either kind shows its group.
- **Compliance.** The Pod, the ReplicaSet and the Deployment carry the same results when autogen is on. So the compliance rate counts top-level owners only, and leaves out a result whose resource a controller owns. The overview finds the owner in `ownerReferences` with `controller: true`, on the Pods, ReplicaSets and Jobs that the host lists.

## Status model

The states live in pure functions that the lists, the details, the Policy section and the overview share.

- **Classic policy.** On Kyverno 1.20 or later, the state is `Not enforced`, whatever the condition says, because 1.20 runs no classic policy. Otherwise `Ready` for `Ready=True`, `Not ready` for `Ready=False`, and `Unknown` without a `Ready` condition or for another value.
- **Image policy.** From `status.conditionStatus.ready`: `true` gives `Ready`, `false` gives `Not ready`, and a missing value gives `Unknown`. If admission is on and the condition `WebhookConfigured` is missing, `true` gives `Unknown`, because `ready` counts only the conditions that are present. The details list `WebhookConfigured` and `RBACPermissionsGranted` as they are.
- **Rule result.** One of `pass`, `fail`, `warn`, `error` and `skip`. Any other value is `Unknown`, never `pass`.
- **Compliance rate.** Pass divided by the sum of pass, fail and warn, over the counted results. `error`, `skip` and `Unknown` stay out of the rate and show as counts of their own. With no counted result, the rate shows no data, never 100 percent.
- **Severity.** One of `critical`, `high`, `medium`, `low` and `info`, shown in that order. An empty or other value is `Unknown`, and it sorts after `info`.

## Versions

The extension is built for Freelens `2.2.0`. It supports Kyverno `1.19` and `1.20`, at `v1.19.2` and `v1.20.0`.
