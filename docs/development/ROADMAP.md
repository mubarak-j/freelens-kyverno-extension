# Roadmap

Goal for `1.0.0`: in Freelens, a user sees the Kyverno policies and the compliance of their cluster. The user also sees why a resource fails a policy, or why Kyverno blocked it.

The features below are built in this order, one pull request each. A pull request ticks its item. Each feature ships in a minor `0.x` release. All of them are read-only.

## Features

- [x] `ClusterPolicy` and `Policy`: lists and details, with the state `Not enforced` on Kyverno 1.20
- [x] `kyverno.io` `PolicyException`: list and details, with its group
- [x] `ImageValidatingPolicy` and `NamespacedImageValidatingPolicy`: lists and details
- [x] `PolicyReport` and `ClusterPolicyReport`: lists and details, and the `openreports.io` notice
- [x] The Policy section on the details of Pod, Deployment, StatefulSet, DaemonSet, ReplicaSet, Job and CronJob
- [x] The blocked requests view
- [x] The overview: compliance rates, most failures and recent blocked requests
- [ ] The overview at scale: measure it with 5,000 reports, measure the cost of the owner lookup, and add paging if the limits of the brief are passed
- [ ] `ValidatingPolicy`, `MutatingPolicy`, `GeneratingPolicy`, `DeletingPolicy` and their namespaced kinds
- [ ] `policies.kyverno.io` `PolicyException`
- [ ] Reports in the `openreports.io` group
- [ ] `CleanupPolicy` and `ClusterCleanupPolicy`
- [ ] Support for Kyverno 1.18, after a check of its CRDs
- [ ] A read-only check on a real cluster that the maintainer names and authorizes, before `1.0.0`

## Later

- Write actions. Each one needs an explicit go from the maintainer, and a dialog in the interface that names the target and what will be written.

## Out of scope

- Writes to the cluster before the maintainer approves one. The user changes policies with their own tools.
- The contents of Secrets that a policy or a report refers to.
- The metrics and other endpoints of Kyverno.
