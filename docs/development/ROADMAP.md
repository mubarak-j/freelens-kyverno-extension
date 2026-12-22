# Roadmap

Goal for v1.0.0: in Freelens, a user sees the Kyverno policies and the compliance of their cluster. The user also sees why a resource fails a policy, or why Kyverno blocked it. A cluster admin audits failures, and an application developer finds the cause of a rejected deploy.

This file is the single source of truth for scope and progress. Update it in every pull request that starts, completes or re-scopes a feature. Nothing moves into or out of the agreed scope without a decision of the maintainer, recorded under "Changes of scope".

The extension is built for Freelens `2.2.0`. It follows Kyverno `1.20.0` and `1.19.2`, reviewed in [SPEC-0001](../specs/SPEC-0001-reconnaissance.md).

## Releases

- **`0.1.0`**: the lists and details of `ClusterPolicy` and `Policy` ([SPEC-0002](../specs/SPEC-0002-classic-policies.md)), for Kyverno 1.19 and 1.20. It is read-only. `0.1.1` fixes a header and is the first version with provenance ([SPEC-0004](../specs/SPEC-0004-first-release.md)).
- **`0.2.0` and later `0.x`**: the other features of M1, each in a minor release once its spec is Verified. They add the image validating policies, the reports, the blocked requests and the compliance of the cluster. Milestone M1 ends with the last of them.
- **`1.0.0`**: milestones M2 to M4.

## Feature inventory and milestones

Derived from the reconnaissance: the kinds of Kyverno at the reviewed releases, and what its users do with them.

Status values: `Planned`, `Draft` (the spec is written, not approved), `Approved`, `In PR`, `Done`.

### M1 - Policies, reports and compliance (read-only)

| Feature                                                                                                   | Spec                                                | Status   |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------- |
| Reconnaissance, and how the extension reaches a cluster                                                   | [SPEC-0001](../specs/SPEC-0001-reconnaissance.md)   | Done     |
| Test environment: the definitions tier and the fixtures, next to the real project                         | [SPEC-0003](../specs/SPEC-0003-test-environment.md) | Done     |
| `ClusterPolicy` and `Policy`: lists and details, with the state `Not enforced` on 1.20                    | [SPEC-0002](../specs/SPEC-0002-classic-policies.md) | Done     |
| `kyverno.io` `PolicyException`: list and details, with its group                                          | SPEC-NNNN                                           | Planned  |
| `ImageValidatingPolicy` and `NamespacedImageValidatingPolicy`: lists and details                          | SPEC-NNNN                                           | Planned  |
| `PolicyReport` and `ClusterPolicyReport`: lists and details, and the `openreports.io` notice              | SPEC-NNNN                                           | Planned  |
| The Policy section on the details of Pod, Deployment, StatefulSet, DaemonSet, ReplicaSet, Job and CronJob | SPEC-NNNN                                           | Planned  |
| The blocked requests view                                                                                 | SPEC-NNNN                                           | Planned  |
| The overview: compliance rates, most failures and recent blocked requests                                 | SPEC-NNNN                                           | Planned  |
| The first release `0.1.0`, trusted publishing and the marketplace entry                                   | [SPEC-0004](../specs/SPEC-0004-first-release.md)    | Approved |
| The pass before the milestone review, with its report                                                     | SPEC-NNNN                                           | Planned  |

The spec of the test environment comes first, because the sessions of every view run on its definitions tier. The spec of the classic policy lists comes next. Probe P6 settled spike S1 of SPEC-0001 for the host, and that spec takes up the rest for the extension (SPEC-0001, S1, "Result of P6"). The spec of the overview carries spikes S2 and S3.

Exit of M1: every view of the table works on the test cluster at Kyverno 1.19.2 and 1.20.0, also for a user with access to some namespaces only. If permissions hide data, the view says so. The pass built in M1 runs again before the review of every later milestone.

### M2 - The other policy kinds (read-only)

| Feature                                                                                               | Spec      | Status  |
| ----------------------------------------------------------------------------------------------------- | --------- | ------- |
| `ValidatingPolicy`, `MutatingPolicy`, `GeneratingPolicy`, `DeletingPolicy` and their namespaced kinds | SPEC-NNNN | Planned |
| `policies.kyverno.io` `PolicyException`                                                               | SPEC-NNNN | Planned |
| Reconnaissance of Kyverno 1.18, before any release claims it                                          | SPEC-NNNN | Planned |

### M3 - Reports and other kinds (read-only)

| Feature                                                             | Spec      | Status  |
| ------------------------------------------------------------------- | --------- | ------- |
| Reports in the `openreports.io` group                               | SPEC-NNNN | Planned |
| Cleanup policies and other kinds that a reconnaissance finds useful | SPEC-NNNN | Planned |

### M4 - Write actions (behind explicit confirmation)

| Feature                                                 | Spec      | Status  |
| ------------------------------------------------------- | --------- | ------- |
| Ground rules of the write actions, and the first action | SPEC-NNNN | Planned |

The first write spec sets the ground rules of every action of the milestone. Nothing in it ships without a test that reads the result back from the cluster.

## Before the first release

- The first publish to npm under the scope `@mubarak-j` is `0.1.0` of [SPEC-0004](../specs/SPEC-0004-first-release.md). npm documents trusted publishing only for a package that exists. In January 2027, npm removes direct publishing with a granular token.

## Out of scope

- Writes to the cluster before M4. The user changes policies with their own tools.
- The contents of Secrets that a policy or a report refers to.
- The metrics and other endpoints of Kyverno.
- Kyverno 1.18 and older, until the reconnaissance of M2.

## Changes of scope

One line for each decision taken after the approval of this roadmap:

- 2026-12-14: the first release supports Kyverno 1.19 and 1.20, not 1.18. A reconnaissance of 1.18 moves to M2. Decided by the maintainer before the approval of this roadmap.
- 2026-12-15: every test runs on the local kind clusters. A read-only check on a real cluster is the last step of the roadmap. Decided by the maintainer.
- 2026-12-22: the extension requires Freelens 2.2.0, not 2.1.0. With 2.2.0, an extension reads the HTTP status of a failed request through a public API (freelensapp/freelens#3372). Decided by the maintainer.
- 2026-12-22: `0.1.0` ships the views of SPEC-0002 alone, before January 2027, so that the package exists before npm removes direct publishing with a token. The other features of M1 follow in later `0.x` releases. Decided by the maintainer.

## Release criteria for v1.0.0

- Every milestone implemented, each feature behind an approved spec.
- As the last step, a read-only check on a real cluster that the maintainer names and authorizes.
