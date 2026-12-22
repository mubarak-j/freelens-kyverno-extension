# Architecture

This document says how the extension reaches the cluster, what runs in which process, and which decisions the specs share. It describes the state now. The decisions come from [SPEC-0001](../specs/SPEC-0001-reconnaissance.md), which holds the evidence. If a later spec changes a decision, its pull request updates this document.

No feature code exists yet. The sections below describe the design that the feature specs build on.

## What runs in which process

The extension runs in the renderer process only. All data come from the Kubernetes API, so the main entry stays empty (SPEC-0001, A1). The models, the stores and the views are renderer code. Code that both processes need goes into `src/common/`, which has none yet.

## How the extension reaches the cluster

The extension reads the cluster through the host. It opens no connection of its own. In order of preference, it uses these paths (SPEC-0001, A2):

1. Watched stores of the Kubernetes API, one model class and one store per kind and version. The lists, the details and the Policy section on workload details read them.
2. The event store of the host, shared with Freelens, for the blocked requests view. A blocked request is an event with the action `Resource Blocked` and a `reportingComponent` from the closed set of R3.31. The reason `PolicyViolation` alone does not mark one, because the background scan writes it too. The view sorts by `eventTime`. Known limit: `Resource Blocked` does not prove that the API server rejected the request (R3.46).
3. On-demand lists. If spike S2 of SPEC-0001 shows that watching every report is too slow, the report views use them.

If the API server denies a list, the list layout of the host shows an empty list with a warning icon (P6.2). The page sees an empty, loaded store, so each page probes its access with a list request of its own (SPEC-0002, F1 to F3). The fallback of S1 is that the view says that the user's permissions hide the data. The spec of the classic lists settles this for the extension (SPEC-0001, S1, "Result of P6"). The state of a policy comes from the model of the extension, not from the host's columns (H1, H2).

The extension finds Kyverno 1.20 from the cluster itself. If any readable classic policy has the condition `Ready=False` with the reason `Unsupported`, the views treat the cluster as Kyverno 1.20 or later. The extension reads no version from a Deployment or an image tag. If no classic policy is readable, the version stays unknown. The classic pages then show the notice of H1, which is true at every release (SPEC-0001, A7).

SPEC-0002 narrows A7. Each page reads the flag from the objects of its own kind, and a details panel from the loaded objects of its kind and the object itself. If `kyverno-init` did not patch some objects of one kind, their state can differ between the two pages (R2.25). The notice of H1 shows on both pages in every case.

## What the extension never does

These limits hold for every view (SPEC-0001, A3):

- It writes nothing to the cluster in `0.1.0`.
- It shows no contents of a Secret that a policy or a report refers to.
- It reads no metrics or other endpoints of Kyverno, and no service proxy.
- It takes no `SelfSubjectRulesReview` as proof that a user can read a cluster-scoped kind. A view acts on the answer of the list itself.
- It parses no event message to find the resource or the policy. It reads `involvedObject` and `related`.

## Decisions the specs share

- **Typed contracts.** The types of each kind are written in this repository from the CRD schemas of Kyverno `v1.20.0`. The image kinds also follow the `kyverno/api` module at `v0.0.1-alpha.5`. Nothing is copied or generated. Three values that are not plain fields get one tested parser each. They are the `policy` field and the `timestamp` of a report result, and the rule of a blocked request (SPEC-0001, A4).
- **Deprecated forms.** The views show every version of `ClusterPolicy`, `Policy` and the `kyverno.io` `PolicyException` with a deprecation label. The extension never generates them (SPEC-0001, A5).
- **Two kinds named `PolicyException`.** One is in `kyverno.io` and one is in `policies.kyverno.io`. Every view that shows either kind shows its group (SPEC-0001, A6).
- **Compliance.** The compliance rate counts top-level owners only. It leaves out a result whose resource a controller owns (SPEC-0001, A8).
- **Status model.** The states of the policies, the results, the compliance rate and the severity follow H1 to H5 of SPEC-0001. The model lives in pure functions that the lists, the details, the Policy section and the overview share.

## Versions

The extension is built for Freelens `2.2.0`. It supports Kyverno `1.19` and `1.20`, reviewed at `v1.19.2` and `v1.20.0` (SPEC-0001, "Versions").
