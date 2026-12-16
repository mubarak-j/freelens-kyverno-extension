# SPEC-0001: Reconnaissance

- **Status:** Approved
- **Milestone:** `M1` (see [ROADMAP.md](../development/ROADMAP.md))
- **Reviewed project:** Kyverno `v1.20.0` (commit `f666af0`), and `v1.19.2` (commit `e63308f`) as the release before it
- **Freelens:** `v2.1.0` (commit `c4700f9`)
- **Dependencies:** none
- **Approval:** the maintainer, 2026-12-15, the spec as drafted

This spec has no code of its own. It goes from Draft to Approved and stays there: the specs that build on it carry the implementation.

## Goal

Fix the facts about Kyverno and Freelens that every other spec of the extension builds on, and the first decisions that follow from them.

## Upstream reference

The sources were read at the tags and commits below. They are a reference for behavior: nothing is copied from them. A citation in this spec starts with the short name of its source, followed by a path inside that source and the lines.

| Short name | Source                                                        | Release          | Commit    | License    |
| ---------- | ------------------------------------------------------------- | ---------------- | --------- | ---------- |
| `K19`      | `github.com/kyverno/kyverno`                                  | `v1.19.2`        | `e63308f` | Apache-2.0 |
| `K20`      | `github.com/kyverno/kyverno`                                  | `v1.20.0`        | `f666af0` | Apache-2.0 |
| `K18`      | `github.com/kyverno/kyverno`, read for R1.22 to R1.25 only    | `v1.18.0`        | `78e7560` | Apache-2.0 |
| `KA19`     | `github.com/kyverno/api`, pinned by `K19` as a pseudo-version | `v0.0.1-alpha.4` | `fb27857` | Apache-2.0 |
| `KA20`     | `github.com/kyverno/api`                                      | `v0.0.1-alpha.5` | `a58ce85` | Apache-2.0 |
| `FL`       | `github.com/freelensapp/freelens`                             | `v2.1.0`         | `c4700f9` | MIT        |
| `GW`       | `github.com/freelensapp/freelens-gateway-api-extension`       | `v1.0.0`         | `a4dd5f8` | MIT        |

The `go.mod` of `K20` replaces the `kyverno/api` module with a commit outside the official repository. A compare on GitHub, read on 2026-12-14, shows that commit as `v0.0.1-alpha.5` plus one change. The change adds the field `autogen.podControllers.enabled` to the policy types and CRDs. So this spec reads `KA20`, the official module, and takes that one field from the CRDs of `K20`.

The brief of the extension, approved by the maintainer on 2026-12-13, is the input of this spec. It is not in the repository. A fact or decision that cites it writes out every value it takes from it.

What was read:

- the CRDs of the kinds in scope (`config/crds`) and the Helm chart (`charts/kyverno`)
- the controllers that write status, reports and events (`pkg/controllers`, `pkg/event`, `pkg/webhooks`, `cmd/kyverno-init`)
- the report helpers (`pkg/utils/report`) and the API types (`api/` of `K19`, `KA19` and `KA20`)
- of Freelens, the extension API documents (`docs/extensions/`), and the stores, detail items and cluster connection of `packages/core`.

## Scope

This reconnaissance covers the kinds and views of the first release, `0.1.0`:

- `ClusterPolicy`, `Policy` and the `kyverno.io` `PolicyException`
- `ImageValidatingPolicy` and `NamespacedImageValidatingPolicy`
- `PolicyReport` and `ClusterPolicyReport`, and the `openreports.io` reports as far as the first release must detect them
- the events of Kyverno, for the blocked requests view
- the permissions of a user who can read some namespaces only
- what Freelens `2.1.0` offers for these kinds.

The first release supports Kyverno 1.19 and 1.20. Kyverno 1.18 is not reviewed here. It gets a reconnaissance of its own before any release claims it (decision of the maintainer, 2026-12-14).

Left to later reconnaissance: the other kinds of `policies.kyverno.io`, the cleanup kinds, and the `openreports.io` reports in full.

The corrections at the end of the digest answer the open questions of the brief, or mark them as open.

## Digest

Each fact gives its source in parentheses, with the short names of the Upstream reference section. A P fact id points to the Probes section. "Both" means that the fact holds at 1.19.2 and at 1.20.0. If the reading of the code and a probe disagree, the probe wins, and the fact says so.

### R1. The surface

`CRD-I` is `config/crds/policies.kyverno.io/policies.kyverno.io_imagevalidatingpolicies.yaml`. `CRD-N` is `config/crds/policies.kyverno.io/policies.kyverno.io_namespacedimagevalidatingpolicies.yaml`. A line cited at K20 in a `kyverno.io` CRD file is one lower at K19. Kyverno 1.20.0 replaces KA20 with a commit that only adds `autogen.podControllers.enabled` (GitHub compare of `kyverno/api` v0.0.1-alpha.5 with commit 748cf374f575, read on 2026-12-14). The commit is two commits ahead and none behind. Every changed file adds the field to `autogen.go`, its deepcopy, the policy CRDs or the generated docs. So that one field is not in KA20, and it shows only in the K20 CRDs. The files cited from KA19 and KA20 are the same at both versions.

#### Classic kinds (`kyverno.io`)

R1.1. ClusterPolicy is cluster-scoped, with the short name `cpol` and the category `kyverno`, at 1.19.2 and 1.20.0. (`K20 config/crds/kyverno/kyverno.io_clusterpolicies.yaml:11-20`).

R1.2. ClusterPolicy serves `v1` and `v2beta1` at both releases, and `v1` is the storage version. (`K20 config/crds/kyverno/kyverno.io_clusterpolicies.yaml:10347-10348`, `K20 config/crds/kyverno/kyverno.io_clusterpolicies.yaml:20404-20405`).

R1.3. Policy is namespaced, with the short name `pol` and the category `kyverno`. It serves `v1` (storage) and `v2beta1` at both releases. (`K20 config/crds/kyverno/kyverno.io_policies.yaml:11-20`, `K20 config/crds/kyverno/kyverno.io_policies.yaml:10349-10350`, `K20 config/crds/kyverno/kyverno.io_policies.yaml:20407-20408`).

R1.4. The `kyverno.io` PolicyException is namespaced, with the short name `polex`. It serves `v2` (storage) and `v2beta1` at both releases. (`K20 config/crds/kyverno/kyverno.io_policyexceptions.yaml:11-20`, `K20 config/crds/kyverno/kyverno.io_policyexceptions.yaml:663-664`, `K20 config/crds/kyverno/kyverno.io_policyexceptions.yaml:1307-1308`).

R1.5. At both releases, every version of these three kinds has `deprecated: true` and a deprecation warning. (`K20 config/crds/kyverno/kyverno.io_clusterpolicies.yaml:58-62`, `K20 config/crds/kyverno/kyverno.io_clusterpolicies.yaml:10387-10391`, `K20 config/crds/kyverno/kyverno.io_policies.yaml:58-62`, `K20 config/crds/kyverno/kyverno.io_policies.yaml:10389-10393`, `K20 config/crds/kyverno/kyverno.io_policyexceptions.yaml:22-25`, `K20 config/crds/kyverno/kyverno.io_policyexceptions.yaml:665-669`).

R1.6. The warning points ClusterPolicy and Policy users to the CEL policy kinds of `policies.kyverno.io`. It points PolicyException users to the `policies.kyverno.io` PolicyException. (`K20 pkg/deprecations/deprecations.go:20-26`, `K20 pkg/deprecations/deprecations.go:52-74`, `K19 pkg/deprecations/deprecations.go:21-27`).

R1.7. Between 1.19.2 and 1.20.0, the schemas of the three CRD files are identical. The only difference is the new annotation `helm.sh/resource-policy: keep`. (diff of the K19 and K20 files in `config/crds/kyverno/`, K20 line 7, `K20 charts/kyverno/charts/crds/templates/kyverno.io/kyverno.io_clusterpolicies.yaml:13`).

R1.8. If the chart installs the CRDs, their labels carry the chart version. (`K20 charts/kyverno/templates/_helpers/_labels.tpl:24-30`, `K20 charts/kyverno/charts/crds/templates/_helpers.tpl:3-9`).

R1.9. At 1.20.0, the Go types of the three kinds are deleted, and `api/kyverno/` has no `v1/` directory. The CRD files are frozen snapshots that Kyverno no longer generates. (listing of `K20 api/kyverno/`, `K20 api/kyverno/v2/`, `K20 api/kyverno/v2beta1/`, `K20 config/crds/kyverno/README.md:29-40`).

R1.10. ClusterPolicy and Policy have a `status` subresource at both releases. (`K20 config/crds/kyverno/kyverno.io_clusterpolicies.yaml:10349-10350`, `K19 api/kyverno/v1/clusterpolicy_types.go:16`).

R1.11. The `kyverno.io` PolicyException has no `status` subresource, no `status` field and no printer columns, at both releases. (`K20 config/crds/kyverno/kyverno.io_policyexceptions.yaml`).

#### Image kinds (`policies.kyverno.io`)

R1.12. ImageValidatingPolicy is cluster-scoped, with the short name `ivpol` and the category `kyverno`, at both releases. (CRD-I lines 9-19 in K19 and K20).

R1.13. NamespacedImageValidatingPolicy is namespaced, with the short name `nivpol` and the category `kyverno`, at both releases. (CRD-N lines 9-19 in K19 and K20).

R1.14. ImageValidatingPolicy serves `v1`, `v1beta1` and a deprecated `v1alpha1` at both releases. `v1beta1` is the storage version. (K19 CRD-I lines 28, 2387-2388, 2398-2399, 4769, 7128-7129, K20 CRD-I lines 28, 2405-2406, 2416-2417, 4805, 7182-7183).

R1.15. NamespacedImageValidatingPolicy serves `v1` and `v1beta1` at both releases. `v1beta1` is the storage version. (K19 CRD-N lines 28, 2387-2388, 2398, 4757-4758, K20 CRD-N lines 28, 2405-2406, 2416, 4793-4794).

R1.16. No version of either image kind sets a deprecation warning text, at either release. (grep of CRD-I and CRD-N in K19 and K20).

R1.17. At 1.20.0, the three ImageValidatingPolicy schemas are the same, apart from the version name. (diff of K20 CRD-I lines 29-2404, 2418-4793 and 4806-7181).

R1.18. Both image kinds have a `status` subresource on each version. (K19 CRD-I lines 2389-2390, 4760-4761, 7130-7131, K19 CRD-N lines 2389-2390, 4759-4760, K20 CRD-I lines 2407-2408, 4796-4797, 7184-7185, K20 CRD-N lines 2407-2408, 4795-4796).

R1.19. The clients, informers and listers of Kyverno use only `v1beta1` of the image kinds, at both releases. (`pkg/client/listers/policies.kyverno.io/` in K19 and K20).

R1.20. At 1.19.2, events about an image policy name `policies.kyverno.io/v1beta1` in `regarding.apiVersion`, the stored version, not `v1`. Only 1.19.2 was probed. (P1.11).

R1.21. From 1.19.2 to 1.20.0, the image CRDs only add lines. They add `enabled` and descriptions under `spec.autogen.podControllers` and under `status.autogen.configs.*.spec.autogen.podControllers`. (diff of CRD-I and CRD-N in K19 and K20, K20 CRD-I lines 1588, 3977, 6365).

R1.22. At 1.18.0, both image kinds exist. ImageValidatingPolicy serves `v1`, `v1beta1` and a deprecated `v1alpha1`, with `v1beta1` as storage. (`K18` CRD-I lines 28, 2311-2312, 2322-2323, 4617, 6900-6901).

R1.23. At 1.18.0, NamespacedImageValidatingPolicy serves `v1` and `v1beta1`, with `v1beta1` as storage. (`K18` CRD-N lines 28, 2311-2312, 2322, 4605-4606).

R1.24. At 1.18.0, the scope, short names and printer columns of the image kinds are the same as at 1.19.2 and 1.20.0. (`K18` CRD-I lines 16-26, CRD-N lines 16-26).

R1.25. 1.19.2 adds three fields that 1.18.0 lacks: `trustedRoot` on the cosign attestor, keyless `additionalExtensions`, and `subjectExpression` on identities. (diff of `K18` CRD-I against K19 CRD-I, hunks at K19 lines 212-320).

#### Report kinds

R1.26. PolicyReport is `wgpolicyk8s.io/v1alpha2`, the only version, served and stored. It is namespaced, with the short name `polr`. (`K20 config/crds/policyreport/wgpolicyk8s.io_policyreports.yaml:9-17,44,358-359`).

R1.27. ClusterPolicyReport is `wgpolicyk8s.io/v1alpha2`, the only version, served and stored. It is cluster-scoped, with the short name `cpolr`. (`K20 config/crds/policyreport/wgpolicyk8s.io_clusterpolicyreports.yaml:9-17,44,359-360`).

R1.28. The report CRD files and the Go types under `api/policyreport` are byte-identical at 1.19.2 and 1.20.0. (`diff -r` of `config/crds/policyreport`, `config/crds/reports` and `api/policyreport` in K19 and K20).

R1.29. EphemeralReport (namespaced, `ephr`) and ClusterEphemeralReport (cluster-scoped, `cephr`) are `reports.kyverno.io/v1`, the only version. (`K20 config/crds/reports/reports.kyverno.io_ephemeralreports.yaml:9-19,60,335-336`, `K20 config/crds/reports/reports.kyverno.io_clusterephemeralreports.yaml:9-19,59,335-336`).

R1.30. The ephemeral kinds are internal input. If the aggregation succeeds, the aggregator merges them into the permanent report and then deletes them. (`K20 pkg/controllers/report/aggregate/controller.go:843-858`).

R1.31. If `openreports.enabled` is `true`, Kyverno writes `openreports.io/v1alpha1` Report (namespaced) and ClusterReport (cluster-scoped) instead of `wgpolicyk8s.io` reports. The default is `false` at both releases. (`K19 charts/kyverno/values.yaml:83-85`, `K20 charts/kyverno/values.yaml:187-190`, `K20 pkg/utils/report/new.go:77-103`, `K20 cmd/reports-controller/main.go:54-56`).

R1.32. If the openreports client and the `wgpolicyk8s.io` CRDs exist, `kyverno-pre` deletes the Kyverno-managed `wgpolicyk8s.io` reports at startup. (`K20 cmd/kyverno-init/main.go:115-131,262-289`, `K19 cmd/kyverno-init/main.go:97-113,244-271`).

R1.33. If reports-server is installed (`reportsServer.enabled`), the chart skips the CRDs of the `wgpolicyk8s.io` and the ephemeral report kinds. (`K20 charts/kyverno/values.yaml:195`, `K20 charts/kyverno/charts/crds/templates/wgpolicyk8s.io/wgpolicyk8s.io_policyreports.yaml:1`, `K20 charts/kyverno/charts/crds/templates/reports.kyverno.io/reports.kyverno.io_ephemeralreports.yaml:1`).

R1.34. A code comment says that reports-server then serves `wgpolicyk8s.io` through its aggregated API. This holds only with reports-server installed. (`K20 cmd/kyverno-init/main.go:117-119`).

R1.35. On such a cluster, a lookup of the `policyreports.wgpolicyk8s.io` CRD fails. Discovery must use the API group list. (`K20 charts/kyverno/charts/crds/templates/wgpolicyk8s.io/wgpolicyk8s.io_policyreports.yaml:1`, `K20 cmd/kyverno-init/main.go:116-119`).

#### What 1.20.0 does to the legacy kinds

R1.36. At 1.19.2, the resource webhook runs legacy policies from the policy cache, which holds only policies with `Ready=True`. (`K19 pkg/webhooks/resource/handlers.go:261-268`, `K19 pkg/controllers/policycache/controller.go:81-86`).

R1.37. At 1.19.2, nothing denies a write because its kind is legacy. The policy webhook tests the policy as before and adds deprecation warnings. (`K19 pkg/webhooks/policy/handlers.go:93-112`).

R1.38. At 1.20.0, Kyverno runs no `kyverno.io` policy in admission or in background scans, and no flag turns this back on. (`K20 charts/kyverno/values.yaml:69-77`, listing of `K20 pkg/`, grep for imports of `api/kyverno/v1` in `K20 cmd` and `K20 pkg`, `K20 pkg/deprecations/block.go:12-28`).

R1.39. The evidence: K20 has no `pkg/policycache`, `pkg/exceptions` or `pkg/autogen`. No code imports `api/kyverno/v1`, and no code calls `RegisterLegacyExecutionEscapeHatch`. (listing of `K20 pkg/`, grep over `K20 cmd` and `K20 pkg`, `K20 pkg/deprecations/block.go:12-28`).

R1.40. The probe shows that 1.20.0 does not enforce them. A Pod that an Enforce ClusterPolicy blocked at 1.19.2 is admitted after the upgrade to 1.20.0. (P4.2).

R1.41. At 1.20.0, `kyverno.io` PolicyExceptions have no effect. The exception flags feed only the `policies.kyverno.io` exception listers. (`K20 cmd/internal/flag.go:142-143`, `K20 cmd/kyverno/main.go:684-700`).

R1.42. At 1.20.0, the admission gate denies every CREATE of the legacy kinds. It denies every UPDATE except the finalizer removal of R1.44, also an update of metadata only. (`K20 pkg/deprecations/block.go:88-119`, lines 107-109, `K20 pkg/deprecations/deprecations.go:76-82`).

R1.43. The gate covers ClusterPolicy, Policy, CleanupPolicy, ClusterCleanupPolicy and PolicyException in `kyverno.io`. (`K20 pkg/deprecations/deprecations.go:20-26`, lines 83-89).

R1.44. The gate passes DELETE on. It allows an UPDATE that only removes finalizers from an object under deletion. (`K20 pkg/deprecations/block.go:95-119`).

R1.45. The gate also denies `/status` updates of the legacy kinds. No code registers a status writer as an exception, also not `kyverno-init`, which writes the status. (`K20 pkg/deprecations/block.go:30-53`, lines 100-106, `K20 cmd/kyverno-init/legacy_status.go:41-85`, called from `K20 cmd/kyverno-init/main.go:84`).

R1.46. The probe saw the status write of `kyverno-init` succeed after the upgrade. Why it passes the gate is not settled. (P3.2).

R1.47. The probe shows the gate at work. Kyverno rejected a create of a ClusterPolicy and of a `kyverno.io` PolicyException, and an update that changed only a label. (P4.3, P4.4).

R1.48. The webhooks of the gate have `failurePolicy: Fail`. This holds for the policy, exception and cleanup webhooks. No flag, environment variable or chart value turns the gate off. (`K20 pkg/controllers/webhook/controller.go:805`, `K20 cmd/kyverno/main.go:173-198`, lines 183-190, `K20 cmd/cleanup-controller/main.go:303-310`, grep over K20).

R1.49. The rejection says that the API stays available for read, list, export and delete. (`K20 pkg/deprecations/deprecations.go:120-123`, P4.3).

R1.50. If `upgrade.acknowledgeLegacyPoliciesNotEnforced` is `false` and legacy objects exist, `helm install` and `helm upgrade` fail. The value does not touch the webhook gate. (`K20 charts/kyverno/values.yaml:69-77`, `K20 charts/kyverno/templates/validate-legacy-policies.yaml:1-90`).

R1.51. The probe shows the same. Without the value, chart 3.10.0 refused the upgrade and counted the 4 legacy objects. (P4.1).

R1.52. If legacy objects exist and the count succeeds, `kyverno-init` of 1.20.0 records one Warning event at pod start. It has the reason `LegacyPolicyPresent` and is on the admission controller Deployment. (`K20 pkg/event/reason.go:11-13`, `K20 cmd/kyverno-init/legacy_policies.go:40-67`, lines 84-135).

R1.53. If metrics export is not disabled, the 1.20.0 admission controller exports the gauge `kyverno_legacy_policies_total` for the three kinds. (`K20 cmd/kyverno/main.go:528-542`, line 534).

R1.54. If legacy policies exist at leader start, the 1.20.0 aggregator queues every Kyverno-managed report once. It drops each result with the source `kyverno`. (`K20 pkg/controllers/report/aggregate/controller.go:423-478`, `K20 pkg/controllers/report/aggregate/utils.go:24-28,93-98`).

R1.55. A report that then has no results left is deleted. (`K20 pkg/controllers/report/aggregate/controller.go:905-908`).

R1.56. The probe shows the pruning at work. After the upgrade, the 13 classic results were gone and the 9 `KyvernoImageValidatingPolicy` results remained. (P2.6).

### R2. What a status holds

#### ClusterPolicy and Policy

R2.1. The status holds `conditions[]`, a deprecated boolean `ready`, `autogen.rules[]`, `rulecount` and `validatingadmissionpolicy`. (`K19 api/kyverno/v1/policy_status.go:22-84`, `K20 config/crds/kyverno/kyverno.io_clusterpolicies.yaml:5231-10346`).

R2.2. `rulecount` holds the required integers `validate`, `generate`, `mutate` and `verifyimages`. (`K19 api/kyverno/v1/policy_status.go:22-84`).

R2.3. `validatingadmissionpolicy` holds the required `generated` (boolean) and `message` (string). Only the generator for ClusterPolicies fills it. (`K19 api/kyverno/v1/policy_status.go:22-84`, `K19 pkg/controllers/admissionpolicygenerator/controller.go:298-310`).

R2.4. The field has no `omitempty`. So every status write of the webhook controller sends it, with zero values for a policy that the generator did not fill. This is inferred from the tag and not probed. (`K19 api/kyverno/v1/policy_status.go:33`).

R2.5. The condition types are a closed set with one value, `Ready`. It means that the policy is in the webhook configurations and in the policy cache. (`K19 api/kyverno/v1/policy_status.go:8-11`).

R2.6. The reasons of `Ready` are a closed set of three values. (`K19 api/kyverno/v1/policy_status.go:13-18`, lines 49-63, `K19 pkg/controllers/webhook/controller.go:657-666`, `K20 cmd/kyverno-init/legacy_status.go:25-37`).

- `Succeeded`, status `True`, 1.19.2: the policy is ready for admission requests. The message is `Ready`.
- `Failed`, status `False`, 1.19.2: the webhook configurations do not include the policy yet. The message is `Not Ready`.
- `Unsupported`, status `False`, 1.20.0: Kyverno does not enforce the policy. The message says so and points to the migration guide.

R2.7. The READY printer column reads the status of `Ready`, and MESSAGE reads its message. (`K20 config/crds/kyverno/kyverno.io_clusterpolicies.yaml:22-57`).

R2.8. At 1.19.2, the webhook controller writes `conditions`, `rulecount` and `autogen` on each reconcile of the resource webhook configurations. (`K19 pkg/controllers/webhook/controller.go:624-700`, called at lines 769 and 789).

R2.9. A 1.19.2 write sets `status.ready` to nil, so the field is absent after it. (`K19 api/kyverno/v1/policy_status.go:61`).

R2.10. If `autoUpdateWebhooks` is off, every policy gets `Ready=True` with the message `Ready`. (`K19 pkg/controllers/webhook/controller.go:656-662`).

R2.11. `rulecount` counts the rules of the policy by type. It skips rules with the prefix `autogen-`. (`K19 pkg/controllers/webhook/utils.go:134-155`).

R2.12. On success, `validatingadmissionpolicy.message` is empty. On failure, it holds the reason. An empty message means success or no generation, and `generated` tells them apart. (`K19 pkg/controllers/admissionpolicygenerator/generate-vap.go:17-27`, line 187, `K19 api/kyverno/v1/policy_status.go:33`).

R2.13. If the webhook watchdog has not reported health yet, the controller keeps the last status. This happens at startup and at a leader change. (`K19 pkg/controllers/webhook/controller.go:625-633`).

R2.14. If a ClusterPolicy has `validatingadmissionpolicy.generated: true`, the webhook controller skips it. Its `Ready`, `rulecount` and `autogen` stay as they were. (`K19 pkg/controllers/webhook/controller.go:1480-1490`).

R2.15. A ClusterPolicy cannot ask for a generated admission policy. If the generation toggle is off, the generator writes nothing. (`K19 pkg/controllers/admissionpolicygenerator/controller.go:234-238`).

R2.16. If the toggle is on and a ClusterPolicy has no rule of type `validate`, the generator skips it. (`K19 pkg/controllers/admissionpolicygenerator/controller.go:248-250`).

R2.17. A new policy has no status until the first reconcile. The reconnaissance deduces this from the code, and no line states it. (`K19 pkg/controllers/webhook/controller.go:624-700`).

R2.18. At 1.20.0, the only writer of the status is `kyverno-init` at pod start. No long-running controller writes it. (`K20 cmd/kyverno-init/legacy_status.go:31-33`, called from `K20 cmd/kyverno-init/main.go:84`, grep over `K20 cmd` and `K20 pkg`).

R2.19. `kyverno-init` sends a merge patch that sets `conditions` to one condition: `Ready`, `False`, reason `Unsupported`. (`K20 cmd/kyverno-init/legacy_status.go:88-106`).

R2.20. The probe shows the same. After the upgrade, every classic policy has `Ready=False` with the reason `Unsupported` as its only condition. (P3.2).

R2.21. The patch replaces only `conditions`. `rulecount`, `autogen` and `validatingadmissionpolicy` keep the values of 1.19.x, as the probe saw for `rulecount`. (`K20 cmd/kyverno-init/legacy_status.go:90-105`, P3.4).

R2.22. If no 1.19.x release reconciled a policy, `rulecount` and `status.autogen.rules` are absent on 1.20.0. This follows from R2.18 and R2.21. (`K20 cmd/kyverno-init/legacy_status.go:90-105`).

R2.23. The patch skips an object that already has this exact condition. (`K20 cmd/kyverno-init/legacy_status.go:73-77`, lines 108-121).

R2.24. After a restart of all controllers, the condition kept the same `lastTransitionTime`. The admission controller logged no status error. (P3.3).

R2.25. If a patch fails, `kyverno-init` logs the error and goes on. The next start tries again. (`K20 cmd/kyverno-init/legacy_status.go:51-55`).

R2.26. A ClusterPolicy or Policy with the reason `Unsupported` marks a 1.20 cluster. (`K20 cmd/kyverno-init/legacy_status.go:25-37`, P3.2).

#### Spec values of ClusterPolicy and Policy that a view filters on

R2.27. The API server fills the CRD defaults on every read. So `admission` (`true`), `background` (`true`), `emitWarning` (`false`) and `validationFailureAction` (`Audit`) always have a value. (`K20 config/crds/kyverno/kyverno.io_clusterpolicies.yaml:89`, lines 105, 112 and 5084).

R2.28. `spec.validationFailureAction` is deprecated as a whole. Its values are a closed set: `Enforce` blocks the request, and `Audit` only reports. `enforce` and `audit` are deprecated lowercase forms. (`K19 api/kyverno/v1/spec_types.go:17-29`, lines 66-69).

R2.29. `rules[].validate.failureAction` accepts only `Audit` and `Enforce`, with no default. If it is empty, 1.19.2 takes `spec.validationFailureAction`. (`K19 api/kyverno/v1/common_types.go:467-474`, `K19 pkg/policycache/cache.go:118-123`).

R2.30. The FAILURE POLICY column reads the deprecated `spec.failurePolicy`. If a policy sets only `spec.webhookConfiguration.failurePolicy`, the column is empty. (`K20 config/crds/kyverno/kyverno.io_clusterpolicies.yaml:35-38`, `K19 api/kyverno/v1/spec_types.go:63-64`).

R2.31. A rule holds exactly one of `mutate`, `validate`, `generate` or `verifyImages`, and that field gives the rule type. (`K19 api/kyverno/v1/rule_types.go:102-114`, lines 235-250).

#### Autogen of ClusterPolicy and Policy

R2.32. At 1.19.2, autogen covers DaemonSet, Deployment, Job, StatefulSet, ReplicaSet, ReplicationController and CronJob. (`K19 pkg/autogen/v1/autogen.go:19`).

R2.33. The generated rules do not go into `spec.rules`. The webhook controller writes them to `status.autogen.rules`. (`K19 pkg/controllers/webhook/controller.go:667-673`).

R2.34. Kyverno does not change a submitted policy. The policy validation clears `status.autogen.rules` only in a deep copy that it scans for variables. (`K19 pkg/validation/policy/validate.go:668`, lines 677-700, `K19 pkg/webhooks/policy/handlers.go:118-120`).

R2.35. A generated rule is named `autogen-cronjob-RULE` for CronJob and `autogen-RULE` for the other controllers, cut to 63 characters. (`K19 pkg/autogen/v1/rule.go:252-258`, lines 320 and 344).

R2.36. Kyverno reads the annotation `pod-policies.kyverno.io/autogen-controllers` but never writes it. (`K19 pkg/autogen/v1/autogen.go:219`, `K19 pkg/webhooks/policy/handlers.go:118-120`).

R2.37. The annotation values are a closed set. Absent or `all` means all controllers, `none` means no autogen, and a comma list names the controllers. (`K19 pkg/autogen/v1/autogen.go:125-132`, `K19 pkg/autogen/v1/rule.go:290-316`).

R2.38. At 1.20.0, nothing computes autogen rules, so `status.autogen.rules` keeps what 1.19.x wrote. (listing of `K20 pkg/`, `K20 cmd/kyverno-init/legacy_status.go:90-105`).

#### PolicyException (`kyverno.io`)

R2.39. The kind has no status. A view reads `spec.exceptions[]`, whose items require `policyName` and `ruleNames[]`. (`K20 config/crds/kyverno/kyverno.io_policyexceptions.yaml:151-173`, lines 656-659).

R2.40. `policyName` is `NAMESPACE/NAME` for a Policy and `NAME` for a ClusterPolicy. `ruleNames` entries are wildcard patterns. (`K19 api/kyverno/v2/policy_exception_types.go:124-131`, lines 143-152).

R2.41. If `spec.background` is empty, it means `true`. (`K19 api/kyverno/v2/policy_exception_types.go:64-67`, lines 86-91).

R2.42. At 1.19.2, Kyverno uses these exceptions only with `--enablePolicyException=true` and a non-empty `--exceptionNamespace`. The chart defaults leave the feature off. (`K19 cmd/internal/engine.go:57-82`, `K19 charts/kyverno/values.yaml:915-920`).

R2.43. With the feature on, a `kyverno.io/v2` PolicyException took effect at 1.19.2. (P4.5).

#### ImageValidatingPolicy and NamespacedImageValidatingPolicy

R2.44. `status.conditionStatus` holds `ready` (boolean), `conditions` (standard conditions) and `message` (string). (K20 CRD-I lines 2333-2399, KA19 and KA20 `api/policies.kyverno.io/v1alpha1/conditions.go:19-32`, alias in KA19 and KA20 `api/policies.kyverno.io/v1beta1/conditions.go:15`).

R2.45. `ready` and `conditions` have `omitempty`, and `message` does not. So a status that the controller wrote always has `message`, as an empty string. (KA19 and KA20 `api/policies.kyverno.io/v1alpha1/conditions.go:23`, line 26, line 31, alias in KA19 and KA20 `api/policies.kyverno.io/v1beta1/conditions.go:15`).

R2.46. `status.autogen.configs` is a map. Each value requires `spec`, a full policy spec, and `targets`. (K20 CRD-I lines 1156-2328).

R2.47. Each target requires `kind`, `resource` and `version`, and has an optional `group`. (K20 CRD-I lines 2306-2322).

R2.48. The status controller writes the status of both kinds. It runs only in the leader of the admission controller. (`K20 cmd/kyverno/main.go:269`, `K19 cmd/kyverno/main.go:297`).

R2.49. The status code is the same at 1.19.2 and 1.20.0. (`pkg/controllers/policystatus/ivpol.go` and `pkg/controllers/policystatus/nivpol.go` in K19 and K20).

R2.50. If every condition has the status `True`, the controller sets `ready` to `true`. Otherwise it sets `false`. (`K20 pkg/controllers/policystatus/ivpol.go:20-29`).

R2.51. On each update, the controller sets a new status object. It builds the conditions by updating the existing ones in place, so a condition that it does not touch keeps its earlier value. (`K20 pkg/controllers/policystatus/controller.go:506`, line 513, `K20 pkg/controllers/policystatus/ivpol.go:39-42`).

R2.52. `SetReadyByCondition` sets the reason `Succeeded` for a `True` status and `Failed` for any other status. It builds the new condition with `lastTransitionTime` set to the current time, cut to seconds, and with no `observedGeneration`. (KA19 and KA20 `api/policies.kyverno.io/v1alpha1/conditions.go:34-45`).

R2.53. It hands the new condition to `meta.SetStatusCondition` of the Kubernetes API machinery. That function decides whether the stored condition takes the new time, and the reconnaissance did not read that library. (KA19 and KA20 `api/policies.kyverno.io/v1alpha1/conditions.go:46`).

R2.54. If the status did not change, the controller writes nothing. (`K20 pkg/controllers/policystatus/ivpol.go:45-52`).

R2.55. The condition types that Kyverno writes are a closed set: `WebhookConfigured` and `RBACPermissionsGranted`. There is no `Ready` condition. (`K20 test/conformance/chainsaw/_step-templates/image-validating-policy-ready.yaml:17-27`, P3.5, KA19 and KA20 `api/policies.kyverno.io/v1beta1/conditions.go:8-10`, the constants that Kyverno uses).

R2.56. The module also defines the type `PolicyCached`, but no code of Kyverno writes it. (KA19 and KA20 `api/policies.kyverno.io/v1beta1/conditions.go:9`, grep for `PolicyCached` in `K19 pkg`, `K19 cmd`, `K20 pkg` and `K20 cmd`).

R2.57. The reasons are a closed set: `Succeeded` with `True` and `Failed` with `False`. (KA19 and KA20 `api/policies.kyverno.io/v1alpha1/conditions.go:35-38`).

R2.58. `WebhookConfigured` with `True` and reason `Succeeded` means that the policy is in the admission webhook configurations. (`K20 pkg/controllers/policystatus/controller.go:539-545`, `K19 pkg/controllers/policystatus/controller.go:526-531`).

R2.59. `WebhookConfigured` with `False` and reason `Failed` means that the last webhook build failed. No test or probe shows this condition, but the module gives its reason. (`K20 pkg/controllers/policystatus/controller.go:539-545`, KA19 and KA20 `api/policies.kyverno.io/v1alpha1/conditions.go:35-38`).

R2.60. `RBACPermissionsGranted` with `True` and reason `Succeeded` means that the reports controller can read every matched resource. This includes the autogen targets. (`K20 pkg/controllers/policystatus/controller.go:462-481`, lines 467-471).

R2.61. `RBACPermissionsGranted` with `False` and reason `Failed` means that a permission is missing. The message lists each one. (`K20 pkg/controllers/policystatus/controller.go:462-481`, `K20 test/conformance/chainsaw/image-validating-policies/autogen/should-not-autogen/policy-assert.yaml:12-16`).

R2.62. If the background scan is off, `RBACPermissionsGranted` is `True` with the reason `Succeeded`. The message says that no permission test is needed. The probe and the module agree on the reason. (P3.6, KA19 and KA20 `api/policies.kyverno.io/v1alpha1/conditions.go:35-38`).

R2.63. The controller never sets `conditionStatus.message` for these kinds. The probe found the field, and R2.45 explains why: it has no `omitempty`, so it is an empty string. (`K20 pkg/controllers/policystatus/controller.go:483-550`, KA19 and KA20 `api/policies.kyverno.io/v1alpha1/conditions.go:31`, P3.5).

R2.64. If admission is off and background is on, the controller does not update `WebhookConfigured`. An earlier value of the condition stays. (`K20 pkg/controllers/policystatus/controller.go:505`, 512, 539).

R2.65. If the webhook controller never recorded the policy, the controller does not update `WebhookConfigured`. The webhook controller records only policies with admission on. (`K20 pkg/controllers/policystatus/controller.go:540-544`, `K20 pkg/controllers/webhook/controller.go:1152-1163`).

R2.66. If admission and background are both off, `ready` depends only on `RBACPermissionsGranted`. This follows from R2.50, R2.64 and R2.65. (`K20 pkg/controllers/policystatus/controller.go:505`, 512, 539-544, `K20 pkg/controllers/webhook/controller.go:1152-1163`).

R2.67. If a webhook build fails, every recorded policy is marked not ready. (`K20 pkg/controllers/webhook/controller.go:650-651`, 665-666, `K20 pkg/controllers/webhook/recorder.go:50-56`).

R2.68. If the status controller has not run yet, `status` is empty. Then `ready` is absent and the READY column is blank. (inference from `K20 pkg/controllers/policystatus/ivpol.go:27-29`).

R2.69. At both releases, the READY printer column has the type `string` and reads `.status.conditionStatus.ready`, a boolean. (CRD-I lines 25-27 in K19 and K20, K20 CRD-I lines 2395-2399).

#### Spec values of the image kinds that a view filters on

R2.70. `validationActions` is a set with the closed values `Deny`, `Audit` and `Warn`. The schema does not require it and gives no default, but its description says it is required. (K20 CRD-I lines 956-994, line 985, enum at 988-991).

R2.71. If `validationActions` is empty, Kyverno uses `Deny`. A conformance test shows the same denial. (KA19 and KA20 `api/policies.kyverno.io/v1alpha1/imagevalidating_policy.go:191-197`, alias in KA19 and KA20 `api/policies.kyverno.io/v1beta1/imagevalidating_policy.go:11`, called at `K20 pkg/cel/policies/ivpol/engine/provider.go:49`, `K20 pkg/cel/policies/ivpol/engine/reconciler.go:105`, 134, `K19 pkg/cel/policies/ivpol/engine/provider.go:40`, `K19 pkg/cel/policies/ivpol/engine/reconciler.go:79`, `K20 test/conformance/chainsaw/image-validating-policies/validation-actions/none/chainsaw-test.yaml:23-29`).

R2.72. `failurePolicy` has the closed values `Ignore` and `Fail`. (K20 CRD-I lines 529-537).

R2.73. If `evaluation.admission` or `evaluation.background` is present, its `enabled` defaults to `true` in the CRD. (K20 CRD-I lines 496-521).

R2.74. If `evaluation`, its `admission` or `background` object, or `enabled` is absent, Kyverno takes that setting as `true`. (KA19 and KA20 `api/policies.kyverno.io/v1alpha1/imagevalidating_policy.go:174-188`, alias in KA19 and KA20 `api/policies.kyverno.io/v1beta1/imagevalidating_policy.go:11`, called at `K20 pkg/controllers/policystatus/controller.go:504-505`, lines 511-512).

#### Autogen of the image kinds

R2.75. The default controllers are `daemonsets`, `deployments`, `replicasets`, `statefulsets`, `jobs` and `cronjobs`. ReplicationController is not one. (`K20 pkg/cel/autogen/data.go:33-90`).

R2.76. The keys of `status.autogen.configs` are a closed set. `defaults` and `cronjobs` are for built-in kinds, and `extract` is for custom workloads. (`K20 pkg/cel/autogen/data.go:11-14`, `K20 pkg/cel/policies/ivpol/autogen/autogen.go:44-46`, line 78, `K20 pkg/cel/autogen/extraction.go:71`).

R2.77. The probe saw `defaults` (Deployment, ReplicaSet, StatefulSet, DaemonSet, Job) and `cronjobs`, each with a full copy of the generated spec (P3.7).

R2.78. The generated configs are not separate objects. They live only in the status of the policy. (`K20 pkg/controllers/policystatus/ivpol.go:31-41`).

R2.79. If `matchConstraints` fails the autogen test, `status.autogen.configs` is empty. The test needs exactly one resource rule, for group `""` and version `v1`, and no object selector, exclude rule or name filter. (`K20 pkg/cel/policies/ivpol/autogen/autogen.go:24-26`, `K20 pkg/cel/autogen/support.go:14-53`).

R2.80. At 1.19.2, autogen needs the resources to be exactly `pods`. At 1.20.0, `pods/ephemeralcontainers` is also accepted. (`K19 pkg/cel/autogen/support.go:38`, `K20 pkg/cel/autogen/support.go:14-53`).

R2.81. If `podControllers.enabled` is `false`, 1.20.0 writes nothing to `status.autogen.configs`. 1.19.2 has no such field. (`K20 pkg/cel/policies/ivpol/autogen/autogen.go:28-32`, `K19 pkg/cel/policies/ivpol/autogen/autogen.go:28-31`, K19 CRD-I lines 446-454).

#### PolicyReport and ClusterPolicyReport

R2.82. The printer columns show `scope.kind`, `scope.name`, the five summary counts and the age. (`K20 api/policyreport/v1alpha2/policyreport_types.go:28-35`, `K20 api/policyreport/v1alpha2/clusterpolicyreport_types.go:31-38`).

R2.83. `summary` has five integers: `pass`, `fail`, `warn`, `error` and `skip`. Kyverno computes them from the results at each write. (`K20 api/policyreport/v1alpha2/common.go:41-62`, `K20 pkg/utils/report/results.go:46-62,366-370`).

R2.84. `scope` is an optional object reference to the resource. `scopeSelector` is optional, and Kyverno never sets it. (`K20 api/policyreport/v1alpha2/policyreport_types.go:42-44`, `K20 pkg/utils/report/new.go:77-110`).

R2.85. In `results[]`, `policy` is the only required field. `timestamp` requires `seconds` and `nanos`. (`K20 config/crds/policyreport/wgpolicyk8s.io_policyreports.yaml:237-238`, lines 233-235).

R2.86. `result` is a closed set: `pass` (met), `fail` (not met), `warn`, `error` (evaluation failed) and `skip` (not selected, or an exception applied). (`K20 api/policyreport/v1alpha2/common.go:24-30,71-79`, enum at `K20 config/crds/policyreport/wgpolicyk8s.io_policyreports.yaml:189-193`).

R2.87. If the policy has `policies.kyverno.io/scored: "false"`, Kyverno turns a `fail` into `warn`. (`K20 pkg/utils/report/results.go:118,217-219`, `K19 pkg/utils/report/results.go:117,220-222`).

R2.88. `severity` is a closed set: `critical`, `high`, `medium`, `low` and `info`. Kyverno copies it from a policy annotation, and any other value becomes empty. (`K20 api/policyreport/v1alpha2/common.go:33-39,81-89`, `K20 pkg/utils/report/results.go:80-94,124`).

R2.89. `category` comes from the annotation `policies.kyverno.io/category`. If `rule`, `message` or `category` is empty, the JSON leaves it out. (`K20 pkg/utils/report/results.go:123`, `K20 api/policyreport/v1alpha2/common.go:91-137`).

R2.90. `source` is a closed set of seven values at both releases. The kinds of 0.1.0 give two of them: `kyverno` (classic policies, 1.19.2 only) and `KyvernoImageValidatingPolicy` (both image kinds). (`K20 pkg/utils/report/source.go:7-15`, `K19 api/kyverno/constants.go:23` and `K20 api/kyverno/constants.go:23` for the value `kyverno`, R1.54).

R2.91. The other five values are `ValidatingAdmissionPolicy`, `MutatingAdmissionPolicy`, `KyvernoValidatingPolicy`, `KyvernoGeneratingPolicy` and `KyvernoMutatingPolicy`. (`K20 pkg/utils/report/source.go:7-15`).

R2.92. For a Kyverno policy, `policy` is `name` for a cluster-scoped policy and `namespace/name` for a namespaced one. (`K20 pkg/utils/report/results.go:97`).

R2.93. The probes show this for ClusterPolicy, Policy and both image kinds. A stale test fixture shows a bare name, and the probe settles it. (P2.4, `K20 test/conformance/chainsaw/namespaced-image-validating-policies/report/background/report.yaml:16`).

R2.94. `source` and the shape of `policy` together give the kind and group of the policy. The version is not in the result. (`K20 pkg/utils/report/results.go:161-214`, `K19 pkg/utils/report/results.go:159-217`).

R2.95. For an admission policy of Kubernetes, `policy` is the rule name of the response. The binding goes to `properties.binding` or `properties.mapBinding`. (`K20 pkg/utils/report/results.go:161-175`).

R2.96. For a classic policy, `rule` is the rule name, or `autogen-<rule>` and `autogen-cronjob-<rule>` for generated rules. (`K19 pkg/autogen/v1/rule.go:252-256,320,344`, P2.1).

R2.97. For an image policy, `rule` is the bare policy name, without the namespace. (`K20 pkg/cel/policies/ivpol/engine/engine.go:776-791`, `K19 pkg/cel/policies/ivpol/engine/engine.go:595-608`, P2.2).

R2.98. For an image policy, `rule` can also be a fixed word. `evaluation` and `match` come with `error`, `exception` with `error` or `skip`, and `mutateDigest` with `skip` or `error`. (`K20 pkg/cel/policies/ivpol/engine/engine.go:731`, 548, 759, 766, 276, 299, 318).

R2.99. For a ValidatingPolicy, `rule` is absent at 1.19.2 and `validation` at 1.20.0. (`K19 pkg/cel/policies/vpol/engine/engine.go:223`, `K20 pkg/cel/policies/vpol/engine/engine.go:270`).

R2.100. `properties.process` comes from the policy spec, not from the path of the result. If background is on, it is `background scan`, also for an admission result. If only admission is on, it is `admission review`. (`K20 pkg/utils/report/results.go:200`, 205, 247-256).

R2.101. If exceptions applied, `properties.exceptions` lists their names, joined by commas, without the namespace. (`K20 pkg/utils/report/results.go:225-231`).

R2.102. If a Pod Security control failed, the result adds `properties.standard`, `version`, `controls` and `controlsJSON`. (`K20 pkg/utils/report/results.go:284-290`, `addPodSecurityProperties`).

R2.103. If a rule has a report property such as `passMessage` or `failMessage`, it replaces the rule message in `message`. (`K20 pkg/utils/report/results.go:127-156`).

R2.104. For an image policy, the message of a pass is `success`. If a matched image was never verified, the pass becomes `fail`. (`K20 pkg/cel/policies/ivpol/engine/engine.go:780`, lines 812-825).

R2.105. On the aggregated path, `resources` is never set. A view finds the resource through `scope`. (`K20 pkg/utils/report/results.go`, `EngineResponseToReportResults`).

R2.106. At 1.19.2, `timestamp` holds seconds only. At 1.20.0, it also holds nanoseconds. (`K19 pkg/utils/report/results.go:118-120`, `K20 pkg/utils/report/results.go:110,119-122`).

R2.107. The aggregator keeps one result per source, policy, rule and resource for classic policies. For CEL policies, it keeps one per source, policy and resource. (`K20 pkg/controllers/report/aggregate/utils.go:56-102`).

R2.108. If two results clash, both releases keep the newer one, and a tie keeps the first one seen. 1.19.2 compares seconds only, and 1.20.0 compares seconds and nanoseconds. (`K19 pkg/controllers/report/aggregate/utils.go:34-37`, `K20 pkg/controllers/report/aggregate/utils.go:37-47`).

R2.109. If `policy` matches no existing image policy, the aggregator drops the result. (`K20 pkg/controllers/report/aggregate/utils.go:68-72`, `K20 pkg/controllers/report/aggregate/controller.go:558-578`).

R2.110. If a result status is not in `--allowedResults`, Kyverno drops it. The default lists all five values. (`K20 cmd/internal/flag.go:186`, `K20 pkg/utils/report/config.go:35-38`).

R2.111. The filter tests the status before a `fail` becomes `warn`. On the generate path, it tests only results that generated resources. (`K20 pkg/utils/report/results.go:296`, lines 217-219, 322-336).

R2.112. If a permanent report has no results left, the aggregator deletes it. A resource that no policy matches has no report. (`K20 pkg/controllers/report/aggregate/controller.go:905-908`).

R2.113. A result does not say whether the policy was in Audit or Enforce mode. (grep for `failureaction` and `validationActions` in `pkg/utils/report` and `pkg/controllers/report` in K19 and K20).

R2.114. If a classic policy blocks a request, no admission result is written. A blocked resource does not exist, so it has no report. (`K19 pkg/webhooks/resource/validation/validation.go:148-153`).

R2.115. If a `Deny` image policy matches a request, no image policy of that webhook call gets an admission result. Their results then come only from the background scan. (`K20 pkg/webhooks/resource/ivpol/handler.go:243-273`, `K20 pkg/controllers/report/background/controller.go:785-801`).

R2.116. If the background scan is off for an image policy, results still come from admission. (P2.5).

### R3. What ties objects together

#### Reports and their resource

R3.1. A permanent report has the name of its resource's `metadata.uid`, at both releases (`K20 pkg/controllers/report/aggregate/controller.go:811, 919`, `K19 pkg/controllers/report/aggregate/controller.go:800, 913`, `K20 pkg/utils/report/new.go:105`). The probe shows it (P2.3).

R3.2. If OpenReports is off, a namespaced resource gets a `PolicyReport` and a cluster-scoped one a `ClusterPolicyReport` (`K20 pkg/utils/report/new.go:93-102`). Off is the chart default, and with it on, these become an `openreports.io` `Report` and `ClusterReport` (`K20 charts/kyverno/values.yaml:188-190`, `K19 charts/kyverno/values.yaml:83-85`, `K20 pkg/utils/report/new.go:79-92`).

R3.3. `scope` holds the resource's `kind`, `namespace`, `name`, `uid` and `apiVersion`. Kyverno copies them from the owner of the ephemeral report (`K20 pkg/controllers/report/aggregate/controller.go:912-918`, `K19 pkg/controllers/report/aggregate/controller.go:906-912`).

R3.4. The report has an owner reference to its resource (`K20 pkg/controllers/report/aggregate/controller.go:920`, `K19 pkg/controllers/report/aggregate/controller.go:914`). The probe shows the owner reference and `scope` (P2.3).

R3.5. The only label of a permanent report is `app.kubernetes.io/managed-by: kyverno`, so a report carries no policy label (`K20 pkg/utils/report/new.go:107`, `K20 api/kyverno/constants.go:6,23`).

R3.6. Kyverno never sets `scopeSelector`, and it never sets `resources` in a result on the aggregated path (`K20 pkg/utils/report/new.go:77-110`, `K20 pkg/utils/report/results.go` `EngineResponseToReportResults`).

R3.7. If a report has no results left, the aggregator deletes it. So a resource that no policy matches has no report (`K20 pkg/controllers/report/aggregate/controller.go:905-908`).

R3.8. Only ephemeral reports carry the `audit.kyverno.io/*` labels and annotations. The same holds for policy labels such as `ivpol.kyverno.io/<name>` (`K20 pkg/utils/report/metadata.go:21-56`, `33-53`, `K20 pkg/utils/report/new.go:17-57`).

R3.9. If OpenReports is off, the report of a workload is the `PolicyReport` named after its UID in its namespace. If the get returns 404, the workload has no results (`K20 pkg/controllers/report/aggregate/controller.go:799-957`, `K19 pkg/controllers/report/aggregate/controller.go:788-939`).

R3.10. Kyverno writes no report for events, and a policy with the label `reports.kyverno.io/disabled` gets no admission reports (`K20 pkg/utils/report/support.go:10-20`, `K20 pkg/utils/report/create_ephemeral.go:15-24`, both).

#### Report results and their policy

R3.11. `source` is a closed set: `kyverno`, `ValidatingAdmissionPolicy`, `MutatingAdmissionPolicy`, `KyvernoValidatingPolicy`, `KyvernoImageValidatingPolicy`, `KyvernoGeneratingPolicy` and `KyvernoMutatingPolicy` (`K20 pkg/utils/report/source.go:7-15`, both).

R3.12. For a Kyverno policy, `policy` is `<name>` for a cluster-scoped policy and `<namespace>/<name>` for a namespaced one (`K20 pkg/utils/report/results.go:97`, both). The probes show it for `Policy` and `NamespacedImageValidatingPolicy` (P2.4).

R3.13. A result names no kind, group or version of its policy (`K20 pkg/utils/report/results.go:111-125`).

R3.14. The kind and group follow from `source` and the `/` in `policy`. For example, `kyverno` with a `/` is a `kyverno.io` `Policy` (`K20 pkg/utils/report/results.go:161-214`, `K19 pkg/utils/report/results.go:159-217`).

R3.15. `KyvernoImageValidatingPolicy` is the source of both image kinds, so only the `/` in `policy` tells them apart (`K20 pkg/utils/report/results.go:199`, `204`).

R3.16. For a Kubernetes admission policy, `policy` holds the rule name of the response, and the binding name goes into `properties.binding` or `properties.mapBinding` (`K20 pkg/utils/report/results.go:161-175`).

R3.17. For a classic policy, `rule` is the rule name. An autogen rule is `autogen-<rule>` or `autogen-cronjob-<rule>`, cut to 63 characters (`K19 pkg/autogen/v1/rule.go:252-256,320,344`).

R3.18. For an image policy, `rule` is the bare policy name. The fixed values `evaluation`, `exception`, `match` and `mutateDigest` mark errors, exceptions and digest steps (`K20 pkg/cel/policies/ivpol/engine/engine.go:276-318, 548, 731, 759-766, 776-791`).

R3.19. `properties.exceptions` lists the names of the applied exceptions, without namespace (`K20 pkg/utils/report/results.go:225-231`).

R3.20. A `kyverno.io` `PolicyException` names its policy in `policyName`, as `NAMESPACE/NAME` for a `Policy` and `NAME` for a `ClusterPolicy` (`K19 api/kyverno/v2/policy_exception_types.go:124-131`).

R3.21. At 1.20.0, the aggregator drops every result with source `kyverno` (`K20 pkg/controllers/report/aggregate/utils.go:24-28,93-98`). After the upgrade, the 13 classic results of the probe were gone (P2.6).

#### Autogen and which resources carry results

R3.22. Classic autogen adds rules for `DaemonSet`, `Deployment`, `Job`, `StatefulSet`, `ReplicaSet`, `ReplicationController` and `CronJob` (`K19 pkg/autogen/v1/autogen.go:19,67-123`). At 1.20.0, `pkg/autogen` does not exist (listing of `K20 pkg/`).

R3.23. CEL autogen covers `DaemonSet`, `Deployment`, `ReplicaSet`, `StatefulSet`, `Job` and `CronJob` by default, without `ReplicationController` (`K20 pkg/cel/autogen/data.go:33-90`).

R3.24. Classic autogen rules go to `status.autogen.rules`, not to `spec.rules`, and at 1.20.0 no code rewrites them (`K19 pkg/controllers/webhook/controller.go:667-673`, `K20 cmd/kyverno-init/legacy_status.go:90-105`). The probe at 1.20.0 shows only that `status.rulecount` keeps its value (P3.4).

R3.25. The classic annotation `pod-policies.kyverno.io/autogen-controllers` selects the controllers, and Kyverno never writes it (`K19 api/kyverno/constants.go:14`, `K19 pkg/autogen/v1/autogen.go:219`).

R3.26. The report code skips no Pod that a controller owns (grep in K19 of `pkg/controllers/report`, `pkg/engine`, `pkg/webhooks` and `pkg/cel`). So results land on the Pod, the ReplicaSet and the Deployment, each in its own report.

R3.27. For classic policies, the probe saw the same results in the three reports. Pod results use the rule name, and ReplicaSet and Deployment results use `autogen-<rule>` (P2.1).

R3.28. For image policies, results land on the Pod, the ReplicaSet and the Deployment. `rule` is the policy name on all three (P2.2, `K20 pkg/cel/policies/ivpol/engine/engine.go:776-790`). With background scan off, an image policy still gets results from admission (P2.5).

#### Events

R3.29. Kyverno writes `events.k8s.io/v1` events. `reportingController` is the source, and `reportingInstance` is `<source>-<pod hostname>` (`K20 pkg/event/controller.go:216-251`, `K19 pkg/event/controller.go:215-246`).

R3.30. The core `v1` view shows an empty `source`, `reportingComponent: kyverno-admission`, and `reportingInstance: kyverno-admission-<pod name>` (P1.12). This settles an open point of the reconnaissance.

R3.31. The sources are `kyverno-admission`, `kyverno-scan`, `kyverno-generate`, `kyverno-mutate`, `kyverno-cleanup` and `globalcontext-controller`, and `kyverno-init` at 1.20.0 only (`K20 pkg/event/source.go:8-18`, `K20 pkg/globalcontext/event/event.go:8-11`).

R3.32. If a request is blocked, Kyverno records one `PolicyViolation` event per failing or erroring rule, on the policy. No event goes on the resource (`K20 pkg/webhooks/utils/event.go:22-31`, both).

R3.33. In that event, `regarding` is the policy (apiVersion, kind, name, namespace, uid), and `related` is the resource (`K20 pkg/event/events.go:16-44`, `K19 pkg/event/events.go:17-45`). The probe shows both fields (P1.1).

R3.34. For an image policy, `regarding.apiVersion` is the stored version, `policies.kyverno.io/v1beta1`, not `v1` (P1.11).

R3.35. If the policy is cluster-scoped, `regarding.namespace` is empty and the event lands in `default`. If it is namespaced, the event lands in the policy's namespace (`K20 pkg/event/controller.go:220-223`). The probes show both cases (P1.3).

R3.36. The note of a policy event is `<Kind> <ns>/<name>: [<rule>] <status> (blocked)`, then a semicolon and the rule message. Without a block, `(blocked)` is absent (`K20 pkg/event/events.go:46-68`, both).

R3.37. If the resource is cluster-scoped, the note drops the namespace. If the rule name is empty, the note drops `[<rule>]` (`K20 pkg/event/events.go:46-68`, both).

R3.38. The rule exists only inside the note, with no field of its own (`K20 pkg/event/events.go:54-58`, both). Kyverno sets `eventTime` at the moment it builds the event (`K20 pkg/event/controller.go:197, 241`, both).

R3.39. The note of a resource event is `policy <policy>/<rule> <status>: <message>`, with no `related` and no policy kind. The `<policy>` part is the bare policy name, also for a namespaced `Policy` (`K20 pkg/event/events.go:115-137, 120-121`, both, P1.6).

R3.40. The action set is `Resource Blocked`, `Resource Passed`, `Resource Generated`, `Resource Mutated`, `Resource Cleaned Up` and `None` (`K20 pkg/event/action.go:6-13`, both).

R3.41. A policy event of a blocked request has `Resource Blocked`. Every other `PolicyViolation` event has `Resource Passed` (`K20 pkg/event/events.go:17-20, 135`, both).

R3.42. If a classic policy fails in Audit at admission, Kyverno records two events: one on the policy with `related`, one on the resource without (P1.5).

R3.43. If an image policy fails in Audit at admission, the probe saw `kyverno-admission` events on the policy only, none on the resource. In the background scan, `kyverno-scan` events land on the policy and on the Deployment, ReplicaSet and Pod (P1.7, P1.8).

R3.44. If a scanned rule is not `pass` or `skip`, the background scan records two `PolicyViolation` events. Their source is `kyverno-scan`, and they never carry `(blocked)` (`K20 pkg/controllers/report/utils/events.go:52-72`, both). The probe saw 64 of them in about 30 minutes (P1.9).

R3.45. So the reason `PolicyViolation` alone does not mark a blocked request. Only `action: Resource Blocked`, or `(blocked)` in the note, marks it (P1.9, `K20 pkg/event/events.go:60-62`).

R3.46. `Resource Blocked` does not prove that the API server rejected the request. If a request matches a `Deny` policy, a failing `Audit` policy in it also gets a blocked event (`K20 pkg/webhooks/resource/vpol/handler.go:109-115`, `K20 pkg/webhooks/resource/ivpol/handler.go:244-250`).

R3.47. At 1.19.2, a blocked classic request gives a blocked event for every failing rule of every Enforce policy. This includes rules that did not cause the block (`K19 pkg/webhooks/resource/handlers.go:158-162`).

R3.48. If the resource name is empty, Kyverno records no event (`K20 pkg/webhooks/utils/event.go:19-21`). The reconnaissance named `generateName` as such a case. The probe saw a named Pod and its event, so the probe wins (P1.4).

R3.49. The event name is the sanitized `regarding` name, a dot and the hex nanoseconds of the controller's clock (`K20 pkg/event/controller.go:219, 238`, both). Sanitizing lower-cases the name, replaces invalid characters with `-`, and can add a leading `a` or a trailing `z` (`K20 pkg/event/controller.go:171-186`).

R3.50. If a note is longer than 1024 bytes, Kyverno 1.19.2 cuts it to 1021 bytes and adds `...` (`K19 pkg/event/controller.go:224-226`). At 1.20.0, the cut moves back to the start of a UTF-8 character (`K20 pkg/event/controller.go:225-230`).

R3.51. At 1.20.0, legacy webhook paths allow every request, and classic policies do not run (`K20 pkg/webhooks/server.go:287-293`). So at 1.20.0 only CEL policies record `PolicyViolation` events.

R3.52. If legacy policies or orphaned webhook configurations exist at a 1.20.0 startup, `kyverno-init` records `LegacyPolicyPresent` or `OrphanedWebhookConfigPresent` (`K20 cmd/kyverno-init/legacy_policies.go:66`, `K20 cmd/kyverno-init/orphaned_webhooks.go:60`). If the events client is set, each event goes on the admission controller Deployment in the Kyverno namespace, with action `None` (`K20 cmd/kyverno-init/legacy_policies.go:84-135`).

R3.53. The chart omits `PolicyApplied` and `PolicySkipped` by default, and keeps `PolicyViolation` and `PolicyError` (`K20 charts/kyverno/values.yaml:1008-1014`, `K19 charts/kyverno/values.yaml:908-914`). The probe saw `--omitEvents=PolicyApplied,PolicySkipped` on the reports controller.

### R4. How the project's own tools do it

The first release is read-only. No view writes to the cluster.

R4.1. The lists and details read each Kyverno kind through `getStore()`. The host creates one API per served version of each CRD (`FL packages/core/src/renderer/before-frame-starts/runnables/setup-auto-crd-api-creations.injectable.ts:62-76`, `FL packages/core/src/extensions/common-api/k8s-api.ts:295-330`).

R4.2. A list page loads and watches its store for the selected namespaces (`FL packages/core/src/renderer/components/kube-object-list-layout/kube-object-list-layout.tsx:131-157`).

R4.3. The overview needs `list` and `watch` on `PolicyReport` and `ClusterPolicyReport`, and computes the rates from `summary` and `results` (`K20 api/policyreport/v1alpha2/common.go:41-62, 91-137`).

R4.4. The Policy section of a workload needs one `PolicyReport`. It can `get` the report by UID, or index a watched store by name or `scope.uid` (`K20 pkg/controllers/report/aggregate/controller.go:803-957`).

R4.5. The blocked requests view needs `list` and `watch` on events. The host's event store reads core `v1` events (`FL packages/core/src/extensions/renderer-api/k8s-api.ts:80, 116`).

R4.6. One list of that store holds at most 1000 events, cluster-wide or per namespace (`FL packages/core/src/renderer/components/events/store.ts:24-33`, `FL packages/core/src/common/k8s-api/kube-object.store.ts:247-288`).

R4.7. If a kind is cluster-scoped, its store always makes one cluster-wide list (`FL packages/core/src/common/k8s-api/kube-object.store.ts:250`). If `isLoadingAll` holds, a namespaced store makes one cluster-wide list, and otherwise one list per namespace (`FL packages/core/src/common/k8s-api/kube-object.store.ts:247-255, 284-288`).

R4.8. For `isLoadingAll`, the load must cover every known namespace, and the cluster must have more than one. Also, the cluster settings must list no `accessibleNamespaces` (`FL packages/core/src/renderer/cluster-frame-context/for-namespaced-resources.injectable.ts:56-59`).

R4.9. The reconnaissance read the Kyverno controllers, the Helm chart and its `reportsServer` option. It read no Kyverno command-line tool, so the brief's description of the CLI stays unchecked.

R4.10. If `reportsServer` serves the reports, the report CRDs are absent, and the same groups come from an aggregated API. So report discovery must use the API group list, not the CRD list (`K20 charts/kyverno/charts/crds/templates/wgpolicyk8s.io/wgpolicyk8s.io_policyreports.yaml:1`, `K20 cmd/kyverno-init/main.go:116-119`).

### R5. Other endpoints

R5.1. Each controller serves `/metrics` over HTTP on port 8000, with a plain Prometheus handler and no authentication (`K20 cmd/internal/flag.go:119`, `K20 pkg/metrics/init.go:110-111`, `K20 cmd/internal/metrics.go:149-170`, both).

R5.2. If `<controller>.metering.secure` is `true`, the chart passes the TLS secret names, and the metrics server uses HTTPS (`K20 charts/kyverno/templates/admission-controller/deployment.yaml:186-188`, `K20 cmd/internal/metrics.go:160-164`). The default is `false`, so the default scheme is HTTP (`K20 charts/kyverno/values.yaml:1565-1573`, `K19 charts/kyverno/values.yaml:1462-1470`).

R5.3. Each controller has a ClusterIP Service `<name>-metrics` on port 8000, port name `metrics-port` (`K20 charts/kyverno/values.yaml:1509-1516`, `K20 charts/kyverno/templates/admission-controller/service.yaml:33-45`).

R5.4. At 1.20.0, the admission controller exports the gauge `kyverno_legacy_policies_total` for the three legacy kinds (`K20 cmd/kyverno/main.go:528-542`).

R5.5. `/health/liveness` and `/health/readiness` are on the webhook server, HTTPS port 9443, with no authentication. They answer with a status code only, 200 or 500 (`K20 pkg/webhooks/server.go:294-295`, `K20 pkg/webhooks/handlers/probe.go:8-18`, both).

R5.6. The admission Service `<fullname>-svc` maps port 443 to the `https` container port (`K20 charts/kyverno/templates/admission-controller/service.yaml:13-17`).

R5.7. Profiling on port 6060 is off by default (`K20 cmd/internal/flag.go:103`, `K20 charts/kyverno/values.yaml:1584`).

R5.8. Neither the reconnaissance nor a probe shows whether the API server proxy reaches the metrics Service. Kyverno adds no authentication, but a user needs `get` on `services/proxy` in the Kyverno namespace (assessment of the reconnaissance, from R5.1).

### R6. Permissions

#### The CRDs that the first release reads

R6.1. `kyverno.io`: `clusterpolicies` (Cluster), `policies` (Namespaced) and `policyexceptions` (Namespaced) (`K20 config/crds/kyverno/kyverno.io_clusterpolicies.yaml:11-20`, `K20 config/crds/kyverno/kyverno.io_policies.yaml:11-20`, `K20 config/crds/kyverno/kyverno.io_policyexceptions.yaml:11-20`).

R6.2. `policies.kyverno.io`: `imagevalidatingpolicies` (Cluster) and `namespacedimagevalidatingpolicies` (Namespaced), at both releases (CRD-I and CRD-N lines 9-19 in K19 and K20).

R6.3. `wgpolicyk8s.io`: `policyreports` (Namespaced) and `clusterpolicyreports` (Cluster) (`K20 config/crds/policyreport/wgpolicyk8s.io_policyreports.yaml:9-17`, `K20 config/crds/policyreport/wgpolicyk8s.io_clusterpolicyreports.yaml:9-17`).

R6.4. The blocked requests view also reads core `events`, and the overview needs the namespaces (`FL packages/core/src/extensions/renderer-api/k8s-api.ts:80`, `FL packages/core/src/main/cluster/cluster-connection.injectable.ts:648-657`).

#### Roles

R6.5. If `admissionController.rbac.create` is `true`, the chart creates the user ClusterRoles. Their templates are the same at both releases (`K20 charts/kyverno/templates/rbac/policies.yaml:1`, `diff -r` of `charts/kyverno/templates/rbac` in K19 and K20).

R6.6. `rbac.roles.aggregate.view` and `rbac.roles.aggregate.admin` default to `true`. The roles then carry `aggregate-to-view` or `aggregate-to-admin` (`K20 charts/kyverno/values.yaml:180-185`, `K20 charts/kyverno/templates/rbac/_helpers.tpl:3-24`).

R6.7. The chart ships no role with `aggregate-to-edit` (grep of `K20 charts/kyverno/templates`, both). Still, `edit` and `admin` hold the same read rules as `view` (P5.1).

R6.8. `<fullname>:rbac:view:policies` grants `get`, `list` and `watch` on `kyverno.io` `policies`, `clusterpolicies`, `cleanuppolicies` and `clustercleanuppolicies` (`K20 charts/kyverno/templates/rbac/policies.yaml:47-64`, `K20 charts/kyverno/templates/rbac/_helpers.tpl:33-35`).

R6.9. The same role grants read on every `policies.kyverno.io` kind, including both image kinds and `policyexceptions` (`K20 charts/kyverno/templates/rbac/policies.yaml:65-82`).

R6.10. `<fullname>:rbac:view:policyreports` grants `get`, `list` and `watch` on `policyreports` and `clusterpolicyreports` (`K20 charts/kyverno/templates/rbac/policyreports.yaml:23-38`).

R6.11. The `:admin:*` roles add `create`, `delete`, `patch` and `update` on the same kinds (`K20 charts/kyverno/templates/rbac/policies.yaml:1-45`, `K20 charts/kyverno/templates/rbac/policyreports.yaml:1-21`, both).

R6.12. No user role lists `kyverno.io` `policyexceptions` (`K20 charts/kyverno/templates/rbac/policies.yaml:9-15, 54-60`). The probe shows that `view`, `edit` and `admin` grant no read on them (P5.2).

R6.13. No user role lists `openreports.io` reports. A grep of `K20 charts/kyverno/templates` for `openreports.io` matches only `templates/reports-controller/clusterrole.yaml`, and no file in `templates/rbac/`.

R6.14. `view` grants `get`, `list` and `watch` on `events`, in the core group and in `events.k8s.io` (P5.3).

#### A user with two namespaces

The probe user is a ServiceAccount bound to `view` in `probe-audit` and `probe-enforce` only.

R6.15. In its two namespaces, the user can list and watch `PolicyReport`, `Policy` and the `policies.kyverno.io` `PolicyException`, and list events (P5.4).

R6.16. In such a namespace, the view rules also cover `NamespacedImageValidatingPolicy` (`K20 charts/kyverno/templates/rbac/policies.yaml:54-82`). The probe did not list this kind for the user.

R6.17. The user cannot list `ClusterPolicy`, `ClusterPolicyReport`, `ImageValidatingPolicy`, `Namespace` or `CustomResourceDefinition` (P5.5).

R6.18. The user cannot list `kyverno.io` `PolicyException`, because `view` does not grant it (P5.5).

R6.19. The user cannot list events in `default`. So the user never sees a blocked request of a cluster-scoped policy (P5.5, `K20 pkg/event/controller.go:220-223`).

R6.20. The user sees blocked events of namespaced policies in its namespaces, because they land in the policy's namespace (`K20 pkg/event/controller.go:220-223`, `K20 pkg/webhooks/resource/vpol/handler.go:65-73`). On its resources, it sees classic Audit and scan events, and no image policy admission events (`K20 pkg/event/events.go:115-137`, P1.7).

#### How the cluster and the host answer

R6.21. For `probe-enforce`, a `SelfSubjectRulesReview` returns `incomplete: false` and lists `get`, `list` and `watch` on `clusterpolicies` and `clusterpolicyreports`. A cluster-wide list of them is forbidden (P5.6).

R6.22. So a rules review overstates the access to cluster-scoped kinds (P5.6). This settles an open point of the reconnaissance.

R6.23. If the cluster settings list `accessibleNamespaces`, the host uses them and lists no namespaces (`FL packages/core/src/main/cluster/cluster-connection.injectable.ts:649-650`). If the namespace list fails for any reason, the host uses the namespace of the kubeconfig context, or none (`FL packages/core/src/main/cluster/cluster-connection.injectable.ts:658-673`).

R6.24. The host runs a `SelfSubjectRulesReview` per allowed namespace. A resource with `list` in one or more of them goes into `resourcesToShow` (`FL packages/core/src/main/cluster/create-request-namespace-list-permissions.injectable.ts:33-58`, `FL packages/core/src/main/cluster/cluster-connection.injectable.ts:676-690`).

R6.25. If a review is incomplete or fails, the host allows every resource in that namespace (`FL packages/core/src/main/cluster/create-request-namespace-list-permissions.injectable.ts:44-50, 69-71`). If no namespace is allowed, `getResourcesToShow` returns no resources (`FL packages/core/src/main/cluster/cluster-connection.injectable.ts:681-683`).

R6.26. For any Kyverno kind, `Renderer.K8sApi.isAllowedResource` returns `true`. Among the reads above, it gives a real answer for `events` and `namespaces` only (`FL packages/core/src/extensions/renderer-api/k8s-api.ts:51-69`, `FL packages/core/src/common/rbac.ts:8, 10, 74`).

R6.27. If the user cannot list CRDs, the host creates the APIs and the Custom Resources tree from API discovery (`FL packages/core/src/renderer/before-frame-starts/runnables/setup-auto-crd-api-creations.injectable.ts:43-54, 78-85`, `FL packages/core/src/renderer/components/custom-resources/discovered-custom-resources.injectable.ts:51-72`).

R6.28. A failed `loadAll` does not throw. The signs of a forbidden kind are `store.failedLoading`, `onLoadFailure` per namespace, and a `getStore()` that throws (`FL packages/core/src/common/k8s-api/kube-object.store.ts:257-278, 291-310, 339-357`, `FL packages/core/src/extensions/common-api/k8s-api.ts:295-330`).

### R7. The host

Every R7 fact holds at FL. The reconnaissance read no other Freelens release.

#### What Freelens shows of the Kyverno kinds without the extension

R7.1. The Custom Resources tree has one item per API group and one child per kind. The child's title is the kind split into words (`FL packages/core/src/renderer/components/custom-resource-definitions/groups-sidebar-items-computed.injectable.ts:36-38, 50-97`).

R7.2. The tree takes its kinds from the CRD list (`FL packages/core/src/renderer/components/custom-resource-definitions/groups-sidebar-items-computed.injectable.ts:102-118`).

R7.3. If the user cannot list CRDs, the host builds its APIs from API discovery, one for each served version. The tree lists each kind once, in its preferred version (`FL packages/core/src/renderer/components/custom-resources/discovered-custom-resources.injectable.ts:47-50, 57-58, 71-72`, `FL packages/core/src/renderer/before-frame-starts/runnables/setup-auto-crd-api-creations.injectable.ts:48`, `FL packages/core/src/renderer/components/custom-resource-definitions/groups-sidebar-items-computed.injectable.ts:113`).

R7.4. The restricted test user cannot list `CustomResourceDefinition`, so the discovery path of R7.3 applies to such a user (P5.5).

R7.5. If a kind is not in the cluster's `resourcesToShow`, its tree item is hidden (`FL packages/core/src/renderer/components/custom-resource-definitions/groups-sidebar-items-computed.injectable.ts:80-83`).

R7.6. The generic list shows Name, Namespace for namespaced kinds, the CRD printer columns with priority 0, and Age. It reads the columns from the preferred version and drops a CRD column named Age (`FL packages/core/src/renderer/components/custom-resources/view.tsx:71-88, 149-173`, `FL packages/kube-object/src/specifics/custom-resource-definition.ts:285-288`).

R7.7. The generic list reads through the CRD's preferred version. If that version is not served, the load error says so (`FL packages/core/src/renderer/components/custom-resources/view.tsx:77, 84, 86, 174-181`).

R7.8. If a kind is known only from discovery, the generic list has no printer columns (`FL packages/core/src/renderer/components/custom-resources/view.tsx:90-105`).

R7.9. The generic details show each printer column, then the conditions. If the CRD is not known, they show only the conditions (`FL packages/core/src/renderer/components/custom-resources/details.tsx:71-108`).

R7.10. The generic details item has order number 100 (`FL packages/core/src/renderer/components/kube-object-details/custom-resource-detail-item.injectable.tsx:47`).

#### How `customResources` changes this

R7.11. The renderer field `customResources` takes model classes. The host reads the group and plural from `crd.apiVersions` and `crd.plural`, or from `apiBase` (`FL packages/core/src/extensions/lens-renderer-extension.ts:85`, `FL docs/extensions/api.md:837-848`).

R7.12. While the extension is enabled, the tree item of each registered kind is hidden. The Definitions list, the host's list and details, the URL and the command palette entry stay (`FL packages/core/src/renderer/components/custom-resource-definitions/groups-sidebar-items-computed.injectable.ts:84-90`, `FL docs/extensions/api.md:850-861`).

R7.13. The generic details item does not read `customResources`, so it stays on a registered kind. If the extension's item has a priority below 200, the generic item shows above it (`FL packages/core/src/renderer/components/kube-object-details/custom-resource-detail-item.injectable.tsx:44-48`, `FL packages/core/src/renderer/components/kube-object-details/kube-object-detail-items/kube-object-detail-item-registrator.injectable.ts:60`).

R7.14. If an entry has no `kind`, no usable `crd` or `apiBase`, or names a core-group resource, the host logs it. That kind stays in the tree (`FL docs/extensions/api.md:898-907`).

R7.15. The field lists the model classes of the kinds that have a page, and listing two versions of one kind is harmless. A kind that the extension only decorates stays out (`FL docs/extensions/migrating-from-v1.md:993-994, 1008-1011`).

#### A details item on the built-in workload kinds

R7.16. The API is the renderer field `kubeObjectDetailItems` (`FL packages/core/src/extensions/lens-renderer-extension.ts:68`).

R7.17. A registration has `kind`, `apiVersions` and `components.Details`, with an optional `priority` and `visible` (`FL packages/core/src/renderer/components/kube-object-details/kube-object-detail-registration.ts:26-32`).

R7.18. `Renderer.K8sApi.detailsFor(Class, options)` builds the registration from a model class. The type of `Details` must then match that class (`FL packages/core/src/extensions/renderer-api/kube-object-registrations.ts:121-134`, `FL docs/extensions/api.md:775-787`).

R7.19. `Renderer.K8sApi` exports the built-in model classes. For such a class, `detailsFor` reads `apiVersions` from `apiBase`, for example `v1` for `Pod` (`FL packages/core/src/extensions/common-api/k8s-api.ts:116`, `FL packages/core/src/extensions/__tests__/kube-object-registrations.test.ts:61-75`).

R7.20. The host's own details match Pod at `v1`, and Job and CronJob at `batch/v1`. They match Deployment, StatefulSet, DaemonSet and ReplicaSet at `apps/v1` (`FL packages/core/src/renderer/components/kube-object-details/kube-object-detail-items/implementations/<kind>-detail-item.injectable.ts:30`, line 32 for DaemonSet and CronJob).

R7.21. If the object's `kind` or `apiVersion` does not match the registration, the item is hidden (`FL packages/core/src/renderer/components/kube-object-details/kube-object-detail-items/kube-object-matches-to-kind-and-api-version.ts:9-12`).

R7.22. If the extension is not enabled for the cluster, or `visible` is false, the item is hidden (`FL packages/core/src/renderer/components/kube-object-details/kube-object-detail-items/kube-object-detail-item-registrator.injectable.ts:48-58`).

R7.23. An extension item gets the order number `300 - (priority || 50)`. The host sorts the items by that number, low first (`FL packages/core/src/renderer/components/kube-object-details/kube-object-detail-items/kube-object-detail-item-registrator.injectable.ts:60`, `FL packages/core/src/renderer/components/kube-object-details/kube-object-detail-items/kube-object-detail-items.injectable.ts:20-25`).

R7.24. The metadata item is 0, the kind's own details are 10, and the events are `Infinity`. So a priority from 1 to 289 puts the item below the host's details and above the events (`FL packages/core/src/renderer/components/kube-object-details/default-kube-meta-details-item.injectable.ts:12-18`, `FL packages/core/src/renderer/components/kube-object-details/kube-object-detail-items/implementations/pod-detail-item.injectable.ts:23`, `FL packages/core/src/renderer/components/kube-object-details/kube-object-detail-items/implementations/kube-event-detail-item.injectable.ts:15-19`).

R7.25. The details panel has no tabs. It is one `Drawer` that renders every enabled item in order (`FL packages/core/src/renderer/components/kube-object-details/kube-object-details.tsx:55-81`).

R7.26. The component gets only `object`. The key of each item includes the object id, so a switch to another object resets the item's local state (`FL packages/core/src/renderer/components/kube-object-details/kube-object-details.tsx:29-32, 71-78`).

R7.27. No extension that the reconnaissance read registers a details item on a built-in kind. The reference extension registers items on its own kinds only, at priority 10 (`GW src/renderer/index.tsx:132-152`).

#### Stores of the CRD kinds

R7.28. For each CRD, the host creates a `KubeApi` for each served version and for the preferred version. These APIs build plain `KubeObject` instances (`FL packages/core/src/renderer/before-frame-starts/runnables/setup-auto-crd-api-creations.injectable.ts:62-76, 96-111`).

R7.29. `LensExtensionKubeObject.getStore()` looks up the API by `kind` and each of `crd.apiVersions`, in order. If no API matches, it throws (`FL packages/core/src/extensions/common-api/k8s-api.ts:295-330`).

R7.30. When a CRD is removed, the host stops the watch of its store and drops the store (`FL packages/core/src/common/k8s-api/api-manager/api-manager.ts:67-75`).

#### The event store

R7.31. `Renderer.K8sApi.eventStore` is the host's single event store. It reads core `v1` events through `eventApi` (`FL packages/core/src/extensions/renderer-api/k8s-api.ts:80, 116`).

R7.32. Its `limit` is 1000, sent on each list call. So a cluster-wide list holds at most 1000 events, and a per-namespace list 1000 per namespace (`FL packages/core/src/renderer/components/events/store.ts:24-33`, `FL packages/core/src/common/k8s-api/kube-object.store.ts:176-184, 247-288`).

R7.33. Its items are sorted newest first by creation time (`FL packages/core/src/renderer/components/events/store.ts:40-45`).

R7.34. The host's Events page and the events item of every details panel share this store. They load it for the selected namespaces (`FL packages/core/src/renderer/components/events/kube-event-details.tsx:54`, `FL packages/core/src/renderer/kube-watch-api/kube-watch-api.ts:137-200`).

R7.35. A load for some namespaces replaces the items of those namespaces and keeps the others (`FL packages/core/src/common/k8s-api/kube-object.store.ts:372-382`).

R7.36. In the core `v1` view of a Kyverno event, `source` is empty and `reportingComponent` is `kyverno-admission` (P1.12).

R7.37. The restricted test user cannot list events in `default`. So it never sees a blocked request of a `ClusterPolicy`, whose events are in `default` (P5.5, P1.3).

#### Which namespaces a store loads

R7.38. If `loadAll()` gets no `namespaces`, it loads the selected namespaces (`FL packages/core/src/common/k8s-api/kube-object.store.ts:321-327`).

R7.39. Three things make the store send one cluster-wide list: more than one known namespace, all of them selected, and no accessible namespaces in the cluster settings. Otherwise it makes one list per namespace (`FL packages/core/src/common/k8s-api/kube-object.store.ts:247-255, 284-288`, `FL packages/core/src/renderer/cluster-frame-context/for-namespaced-resources.injectable.ts:56-59`).

R7.40. If the namespace filter is empty, the selected namespaces are all known namespaces. The known namespaces come from the cluster settings, the API's namespace list, or the connection's allowed namespaces (`FL packages/core/src/renderer/cluster-frame-context/for-namespaced-resources.injectable.ts:26-44`).

R7.41. `store.contextItems` holds the items in the selected namespaces, plus every cluster-scoped item (`FL packages/core/src/common/k8s-api/kube-object.store.ts:162-170`).

R7.42. `Renderer.Component.NamespaceSelectFilter` is exported (`FL packages/core/src/extensions/renderer-api/components.ts:145`).

#### How a store reports a denied list

R7.43. A failed `loadAll` does not throw. It logs, resets the store and sets `failedLoading` (`FL packages/core/src/common/k8s-api/kube-object.store.ts:339-357`).

R7.44. If `onLoadFailure` is given and a cluster-wide list fails, the store calls it and clears its items (`FL packages/core/src/common/k8s-api/kube-object.store.ts:257-278`).

R7.45. If `onLoadFailure` is given and one namespace fails, the store calls it for that namespace and keeps the others. Without it, one failed namespace fails the whole load (`FL packages/core/src/common/k8s-api/kube-object.store.ts:291-310`).

R7.46. `KubeObjectListLayout` shows load errors as a warning icon with a tooltip (`FL packages/core/src/renderer/components/kube-object-list-layout/kube-object-list-layout.tsx:146-183`).

R7.47. The extension has three signs that a list is denied: `store.failedLoading`, `onLoadFailure` per namespace, and a `getStore()` that throws (`FL packages/core/src/common/k8s-api/kube-object.store.ts:257-278, 291-310, 339-357`, `FL packages/core/src/extensions/common-api/k8s-api.ts:295-330`).

#### What the host knows about permissions

R7.48. If the cluster settings list accessible namespaces, the host uses them and lists no namespaces. Otherwise it lists them, and on any error it uses the namespace of the kubeconfig context (`FL packages/core/src/main/cluster/cluster-connection.injectable.ts:649-651, 658-672`).

R7.49. The host runs a `SelfSubjectRulesReview` per allowed namespace. A resource listable in one or more of them goes into `resourcesToShow` (`FL packages/core/src/main/cluster/create-request-namespace-list-permissions.injectable.ts:33-58`, `FL packages/core/src/main/cluster/cluster-connection.injectable.ts:676-690`).

R7.50. The host keeps no answer per namespace. If a review is incomplete or fails, the host allows every resource in that namespace (`FL packages/core/src/main/cluster/create-request-namespace-list-permissions.injectable.ts:44-50, 69-71`).

R7.51. `Renderer.K8sApi.isAllowedResource(name)` answers only for built-in names such as `events`. It returns `true` for every Kyverno kind and is not reactive (`FL packages/core/src/extensions/renderer-api/k8s-api.ts:51-69`, `FL packages/core/src/common/rbac.ts:10, 74`).

R7.52. For the restricted user, a review in one namespace lists `list` on `clusterpolicies` and `clusterpolicyreports`, while a cluster-wide list is forbidden. So a rules review overstates access to cluster-scoped kinds (P5.6).

#### What the reference extension does that must not be copied

R7.53. The overview of the reference extension loads each kind for the names in `namespaceStore.items`. If the namespace list is forbidden, that list is empty, and namespaced kinds load nothing (`GW src/renderer/pages/overview.tsx:65-69, 75`, `FL packages/core/src/common/k8s-api/kube-object.store.ts:284-288`).

R7.54. It wraps each `loadAll` in `try`, but `loadAll` does not throw. So a forbidden kind gets an empty chart, which the page hides (`GW src/renderer/pages/overview.tsx:39, 74-80`, `FL packages/core/src/common/k8s-api/kube-object.store.ts:339-357`).

R7.55. The extension must not copy either pattern. Each one turns a denied list into "no data" without a notice (from R7.53 and R7.54).

#### The API version that `engines.freelens` admits

R7.56. The repository declares `engines.freelens` as `^2.1.0`, and its integration matrix runs `v2.1.0` only (`package.json:17`, `.github/workflows/integration-tests.yaml:25-28`).

R7.57. `^2.1.0` admits Freelens 2.1 and every later 2.x release. The host ignores the patch, and every export is stable for the major (`FL docs/extensions/api.md:1308-1353`).

R7.58. So no 2.0 host loads the extension (`FL docs/extensions/api.md:1323-1331`).

### Corrections to the brief

Each entry gives a status: confirmed, corrected, dropped, open, answered (a question of the brief), settled (a `[check]` that a later source settled) or a limit (a question whose answer comes with a limit). "Corrected" also covers a `[check]` that the brief left blank and the sources now fill.

#### The `[check]` facts of the brief, sections 3 and 4

C1. Confirmed. `EphemeralReport` and `ClusterEphemeralReport` are internal. The aggregator merges them into the permanent report and then deletes them (`K20 pkg/controllers/report/aggregate/controller.go:850-859, 893-895`).

C2. Corrected. For a blocked request, Kyverno records the `PolicyViolation` event on the policy, not on the resource. `regarding` is the policy and `related` is the resource (`K20 pkg/event/events.go:16-44`, P1.1).

C3. Confirmed, with a limit. Kyverno writes one report per resource that has one or more results, named after its `metadata.uid`. A cluster-scoped resource gets a `ClusterPolicyReport` (`K20 pkg/controllers/report/aggregate/controller.go:905-919`, `K20 pkg/utils/report/new.go:93-105`, P2.3).

C4. Settled. Kyverno is a graduated project of the CNCF since March 2026 (announcement of the CNCF of 2026-03-24, read 2026-12-14).

C5. Settled. The Linux Foundation lists "Kyverno" in its trademark list, and the 2024 US filing for it is in the name of The Linux Foundation. The registration status is not confirmed. The README and `AGENTS.md` say that Kyverno is a trademark of The Linux Foundation (trademark list of The Linux Foundation, read 2026-12-14, and decision of the maintainer, 2026-12-14).

C6. Open. The reconnaissance read no Kyverno CLI, so its `apply` and `test` commands stay unread. The maintainer approved this as a deviation (see Notes and deviations).

C7. Not a `[check]`. The brief marks the fact about the separate report tool in section 4 as settled from a source. The reconnaissance did not read it again, so it stands as the brief states it (brief).

#### The questions of the brief, section 8

C8. Question 1, answered. The event of a blocked request is on the policy. A `ClusterPolicy` or `ImageValidatingPolicy` event is in `default`. A namespaced policy's event is in the policy's namespace (`K20 pkg/event/controller.go:220-223`, P1.3).

C9. Question 1, answered. The note of a blocked event gives the resource, the rule in brackets, the status, the mark `(blocked)` and then the rule message. The rule is only in the note, with no field of its own (`K20 pkg/event/events.go:46-68`, P1.2).

C10. Question 1, answered. If a scan result is not pass or skip, Kyverno records two `PolicyViolation` events, on the resource and on the policy. They have `reportingController: kyverno-scan` and `action: Resource Passed` (`K20 pkg/controllers/report/utils/events.go:52-72`, P1.8).

C11. Question 1, observed by the probe. At admission, an Audit failure of an image policy recorded events on the policy only, none on the resource. The background scan recorded events on both (P1.7, P1.8).

C12. Question 1, corrected by the probe. The reconnaissance expected no event for a Pod with `generateName`, because both paths skip an empty name. In `probe-enforce`, a classic `ClusterPolicy` blocked such a Pod, which had a name and an event (`K20 pkg/webhooks/utils/event.go:19`, P1.4).

C13. Question 1, corrected. The reason `PolicyViolation` alone does not mark a blocked request. Only `action: Resource Blocked` does, which changes item 3 of brief section 2 (P1.9, `K20 pkg/event/events.go:17-20`, brief).

C14. Question 1, a limit. If any matched CEL policy has `Deny`, every failing policy of the request gets `Resource Blocked`. So the mark does not prove that the API server rejected the request (`K20 pkg/webhooks/resource/vpol/handler.go:109-115`, `K20 pkg/webhooks/resource/ivpol/handler.go:244-250`).

C15. Question 2, answered. Kyverno 1.20.0 does not enforce existing classic policies, so the chart text is right. A Pod blocked at 1.19.2 was admitted at 1.20.0 (P4.2, `K20 charts/kyverno/values.yaml:69-77`).

C16. Question 2, answered by the probe. After the upgrade, each classic policy has `Ready=False` with the reason `Unsupported`, and it stays after a restart. Whether a restart patches an object that the first upgrade missed is not probed (P3.2, P3.3).

C17. Question 2, answered. The gate rejects creates and updates of a classic policy, except finalizer removal during deletion. The code also knows allowed subresources and an escape hatch, but nothing registers either at 1.20.0 (R1.39, R1.45). Its message says that read and delete stay (`K20 pkg/deprecations/block.go:89-90, 101-104, 107-108`, P4.3, P4.4).

C18. Question 3, answered. Both kinds use the same `source` and `policy` fields with different values, `kyverno` and `KyvernoImageValidatingPolicy` (`K20 pkg/utils/report/source.go:7-15`). A result names no kind or group, but `source` and the `/` in `policy` give both (`K20 pkg/utils/report/results.go:97`, P2.4).

C19. Question 3, answered. After the upgrade to 1.20.0, no result has `source: kyverno`. The image policy results remain (P2.6, `K20 pkg/controllers/report/aggregate/controller.go:423-478`).

C20. Question 4, answered. The report has the resource's `metadata.uid` as its name and is in the resource's namespace. Its owner reference and `scope` point at the resource (`K20 pkg/controllers/report/aggregate/controller.go:912-920`, P2.3).

C21. Question 4, answered. The Policy section gets the report named after the workload's uid in its namespace, or indexes a store by name or `scope.uid`. The only label is `app.kubernetes.io/managed-by: kyverno` (`K20 pkg/controllers/report/aggregate/controller.go:803-957`, `K20 pkg/utils/report/new.go:105-107`).

C22. Question 5, answered. With autogen on, the Pod, the ReplicaSet and the Deployment each get their own report with the same results. Pod results use the rule name and controller results use `autogen-<rule>` (P2.1, `K19 pkg/autogen/v1/autogen.go:19,67-123`).

C23. Question 5, answered. Image policy results also land on the Pod, the ReplicaSet and the Deployment. The rule is the policy name (P2.2, `K20 pkg/cel/policies/ivpol/engine/engine.go:776`).

C24. Question 6, open. The load time and memory with 5,000 reports is a spike, assigned to the spec of the overview (brief).

C25. Question 7, answered. `PolicyError` matters to the cluster admin (assessment of the reconnaissance). `LegacyPolicyPresent` and `OrphanedWebhookConfigPresent` are new at 1.20.0, and `PolicyApplied` and `PolicySkipped` are omitted by default (`K20 pkg/event/reason.go:6-18`, `K20 charts/kyverno/values.yaml:1008-1014`).

C26. Question 7, answered. If legacy policies or orphaned webhook configurations exist, `kyverno-init` records one event for each, once per run, on the admission controller Deployment. It runs at every pod start, and `--omitEvents` does not filter these events (`K20 cmd/kyverno-init/legacy_policies.go:65-66, 78-135`, `K20 cmd/kyverno-init/main.go:83-84`).

C27. Question 8, answered for the extensions read. No extension that the reconnaissance read shows a section on built-in workload panels. Registration uses `kubeObjectDetailItems` with `detailsFor` (R7.16 to R7.27).

#### Wording changed by decisions of the maintainer

These are decisions of the maintainer, not facts of a source.

C28. Decision. The "Policy tab" of brief section 2, item 4, becomes a "Policy" section in the details panel stack. It is registered with `Renderer.K8sApi.detailsFor` (decision of the maintainer, 2026-12-14).

C29. Decision. If a controller owns a resource, the compliance rate of brief section 2, item 2, does not count it. The reason is that autogen makes the Pod, the ReplicaSet and the Deployment each carry the same results (C22) (decision of the maintainer, 2026-12-14).

C30. Decision. The test cluster of brief sections 1 and 7 is kind inside the colima Docker runtime, not k3s. The cluster is `kyverno`, with context `kind-kyverno` (decision of the maintainer, 2026-12-14).

C31. Decision. The scope of `0.1.0` stays classic policies and `ImageValidatingPolicy`, as in the brief. The other CEL kinds come in the next release (decision of the maintainer, 2026-12-14).

C32. Decision. The npm scope that brief section 1 left open belongs to the maintainer's own npm account (decision of the maintainer, 2026-12-14).

C33. Decision. The CI agent workflows that brief section 1 left open are not added for now. The first milestone review decides again (decision of the maintainer, 2026-12-14).

C34. Decision. The script of brief section 7 goes into the repository in the SPEC-0001 PR, with synthetic manifests under `examples/` (decision of the maintainer, 2026-12-14).

### Not settled

#### R1

- **Kyverno 1.18 of the classic kinds and the reports.** The reconnaissance read 1.18 for neither `kyverno.io` nor `wgpolicyk8s.io`. Only the brief states their versions there. The brief covers Kyverno 1.18 to 1.20, and only the image policy reading covers 1.18.0.
- **Why the status patch of `kyverno-init` passes at 1.20.0.** The gate denies `/status` updates and registers no writer (R1.45). But the probe saw the patch succeed (R1.46). The reconnaissance guesses that the old webhook configurations of 1.19.x had no `/status` rule at that start. A later patch of an unpatched object is not tested (C16).
- **Delete of a legacy object at 1.20.0.** The code passes it on, and the probe did not try it (P4.4, C17).
- **The text of kyverno#17535.** It is not read. The 1.20.0 source and the probe answer question 2 of the brief without it.

#### R2

- **Status of the image kinds at 1.18.** The reconnaissance read only the 1.18.0 CRDs. The status code and the condition values at 1.18 are not read.
- **`WebhookConfigured` with `False`.** No test or probe shows it. The module settles its reason (R2.59).
- **In-place update of a condition.** The module hands the condition to an API machinery library that the reconnaissance did not read (R2.53). So whether a stored `lastTransitionTime` changes at each update is not settled.
- **Status of a new classic policy at 1.19.2.** That it has no status before the first reconcile is a deduction (R2.17).
- **A `kyverno.io/v2` PolicyException at 1.19.2 with the feature off.** Whether it reaches the exception webhook is not probed.
- **The autogen annotation test at 1.19.2.** Whether an unusual value gives a warning or an error is not traced.
- **Zero values of `validatingadmissionpolicy`.** That every status write sends the field is inferred from the Go tag and not probed (R2.4).

#### R3

- **Image policy resource events at admission.** Code and probe disagree (C11). The code builds them, and the probe saw none. If `blocked` is false, the code also adds an event on the resource (`K20 pkg/webhooks/resource/ivpol/handler.go:275, 292-296`, `K20 pkg/webhooks/utils/event.go:28-31`).
- **Events at 1.20.0.** At 1.20.0, the probes read the blocked request of an image policy (P1.10), its stored version (P1.11) and the `LegacyPolicyPresent` event (P1.15). No classic `PolicyViolation` event appeared after the upgrade, but no probe tried to cause one.
- **Matched policies.** Whether `response.Policies` in the `vpol` and `ivpol` handlers holds only the matched policies is not traced.
- **The `openreports.io` JSON shape.** The reconnaissance did not read the module. So the field names of `Report`, and how a result names its resource, are not known.
- **How long events stay.** The API server uses the default `--event-ttl` (P1.13). No reading or probe recorded how long Kyverno events stay, which bounds the "recent only" view.

#### R4

- **The Kyverno command-line tool.** The reconnaissance read none (R4.9).
- **Which 1000 events the host's store keeps.** The API server picks the 1000 events of a namespace with more (R4.6, R7.32). Which ones it picks is not probed.
- **reports-server.** Whether its aggregated API supports watch and selectors like the CRDs is not in the source.

#### R5

- **The metrics Service through the API server proxy.** Whether the service proxy reaches `<name>-metrics:8000` is not probed (R5.8).

#### R6

- **The restricted user in Freelens.** The restricted user cannot list CRDs. What Freelens shows to such a user is not probed in the app.
- **`NamespacedImageValidatingPolicy` for the restricted user.** The access comes from the chart only, without a probe (R6.16).
- **Kyverno 1.18.** The reconnaissance read no 1.18 source for R3 to R6.

#### R7

- **Later Freelens releases.** The reconnaissance read Freelens `v2.1.0` only. No R7 fact is read at a later 2.x release, which `^2.1.0` admits.
- **2.0.0 against 2.1.0.** The API differences between the two releases are not read.
- **Generic details above a Kyverno item.** P6.12 shows the stack without an extension item. How it looks with one is not probed, because the extension has no item yet.
- **Other extensions.** Extensions that the reconnaissance did not read are not searched for a details item on built-in workload kinds.

#### Corrections

- **C6.** The Kyverno CLI is not read (see Notes and deviations).
- **C24.** The 5,000-report spike belongs to the overview spec.

## Probes

The facts below come from probes on a kind cluster on 2026-12-14: kind `v0.33.0` with Kubernetes `v1.37.0`. The probes of 1.19.2 ran on a cluster built by hand. `pnpm e2e:cluster:up` now builds the same cluster with the same objects, from `examples/environment/`. The probes of 1.20.0 ran on clusters built both ways. Kyverno `v1.19.2` came from chart `3.9.2` and was upgraded to `v1.20.0` with chart `3.10.0`. Both charts ran with their default values, except two: `features.policyExceptions.enabled=true` and `features.policyExceptions.namespace=*`. The agent chose these two for the test cluster, and the maintainer did not decide them. The objects are synthetic. Each fact names the release it was seen at and what was tried.

### P1. Events

P1.1. At 1.19.2, a request that an Enforce `ClusterPolicy` denies records one `PolicyViolation` event, on the policy only. `regarding` is the policy, `related` is the resource, and `action` is `Resource Blocked`. Tried: a Pod, a Pod with `generateName` and a Deployment in `probe-enforce`, against `probe-require-team-label`.

P1.2. The note of a blocked request has the form `<Kind> <namespace>/<name>: [<rule>] fail (blocked); <message>`. Seen at 1.19.2 on the requests of P1.1.

P1.3. The event of a `ClusterPolicy` or an `ImageValidatingPolicy` has an empty `regarding.namespace` and is in the namespace `default`. The event of a `Policy` or a `NamespacedImageValidatingPolicy` is in the namespace of the policy. Seen at 1.19.2 on the events of P1.1, P1.5, P1.7 and P1.10.

P1.4. A Pod created with `generateName` has its name at admission, so its blocked request gets an event (`blocked-gen-bjdvv`). Seen at 1.19.2 with `probe-require-team-label`.

P1.5. At 1.19.2, an Audit failure of a classic policy at admission records two events. One is on the policy, with `related` set to the resource. One is on the resource, with no `related`. `action` is `Resource Passed`. Tried: Deployment `probe-audit/audit-fails` against the Audit `ClusterPolicy` and `Policy`.

P1.6. The note of an event on the resource has the form `policy <name>/<rule> fail: <message>`. The policy name has no namespace, also for a `Policy`. Seen at 1.19.2 on the events of P1.5.

P1.7. At 1.19.2, an Audit failure of an `ImageValidatingPolicy` at admission records events on the policy only, one per resource, with `reportingController: kyverno-admission`. No event on the resource was seen. Tried: a Deployment with an image tagged `latest` in a namespace where only Audit policies match.

P1.8. At 1.19.2, the background scan records `PolicyViolation` events with `reportingController: kyverno-scan`, for classic and image policies. Each failure gets an event on the policy, with `related` set, and one on the resource. `action` is `Resource Passed`. Seen on the objects of `probe-audit`.

P1.9. In about 30 minutes, the small test cluster got 64 events from `kyverno-scan`, next to 28 from `kyverno-admission`. So the reason `PolicyViolation` alone does not mark a blocked request. Only `action: Resource Blocked` does. Seen at 1.19.2.

P1.10. A request that a Deny `NamespacedImageValidatingPolicy` denies records one event on the policy, with `action: Resource Blocked`. The webhook is `nivpol.validate.kyverno.svc-fail`. Seen at 1.19.2 and 1.20.0. Tried: a Pod with an image from `docker.io` in `probe-enforce`.

P1.11. The events of image policies name `regarding.apiVersion: policies.kyverno.io/v1beta1`, the stored version. Seen at 1.19.2 and 1.20.0, on the events of P1.7 and P1.10.

P1.12. The core `v1` view of an event shows an empty `source` and `reportingComponent: kyverno-admission`. `reportingInstance` is `kyverno-admission-<pod name>`. Seen at 1.19.2 on the events of P1.1.

P1.13. The API server of the test cluster runs without `--event-ttl`, so the Kubernetes default applies. Seen on the cluster of 1.19.2 and 1.20.0.

P1.14. The core `v1` view of a Kyverno event carries `action`, `related`, `reportingComponent` and `message`. `involvedObject` holds what `regarding` holds. `firstTimestamp` and `count` are empty, and `eventTime` is set. Read at 1.20.0, on the blocked request events of P1.1.

P1.15. At 1.20.0, `kyverno-init` recorded one `LegacyPolicyPresent` event, with `action: None` and `reportingComponent: kyverno-init`. It is on the Deployment `kyverno/kyverno-admission-controller`. Seen after the upgrade of P4.1.

### P2. Reports

P2.1. At 1.19.2, with autogen on, the Pod, the ReplicaSet and the Deployment of one Deployment each get a `PolicyReport` with the same classic results. Pod results use the rule name. ReplicaSet and Deployment results use `autogen-<rule>`. Tried: the Deployments `audit-fails` and `audit-passes` in `probe-audit`.

P2.2. Image policy results also land on the Pod, the ReplicaSet and the Deployment. Their `rule` is the policy name on all three. Seen at 1.19.2 on the same Deployments.

P2.3. The name of a report is the UID of its resource, and its owner reference and `scope` point at the resource. Seen at 1.19.2 on the reports of P2.1.

P2.4. `source` is `kyverno` for classic policies and `KyvernoImageValidatingPolicy` for image policies. `policy` is `<name>` for the cluster kinds and `<namespace>/<name>` for the namespaced kinds. Seen at 1.19.2 on the reports of `probe-audit` and `probe-enforce`.

P2.5. An image policy with the background scan off still gets results, from admission, with `properties.process: admission review`. Seen at 1.19.2 with `probe-ivp-no-background`.

P2.6. Before the upgrade, the reports held 13 results with `source: kyverno` and 9 with `source: KyvernoImageValidatingPolicy`. After the upgrade to 1.20.0, no result with `source: kyverno` remains, and the 9 image policy results remain.

### P3. Status

P3.1. At 1.19.2, a classic policy has the condition `Ready=True` with the reason `Succeeded`. Seen on the three classic policies of `examples/environment/`.

P3.2. After the upgrade to 1.20.0, every classic policy has one condition: `Ready=False` with the reason `Unsupported`. Its message says that the policy is not enforced.

P3.3. After a restart of all controllers at 1.20.0, the condition stays with the same `lastTransitionTime`. The admission controller logs no status error.

P3.4. At 1.20.0, `status.rulecount` keeps its 1.19.2 values.

P3.5. An image policy keeps its status in `status.conditionStatus`: `ready`, `conditions` and `message`. The conditions are `WebhookConfigured` and `RBACPermissionsGranted`, both `True` with the reason `Succeeded`. Seen at 1.19.2 on the three image policies.

P3.6. If the background scan of an image policy is off, `RBACPermissionsGranted` is `True` with the reason `Succeeded`. Its message says that no reporting permissions are needed. Seen at 1.19.2 with `probe-ivp-no-background`.

P3.7. `status.autogen.configs` of an image policy holds the keys `defaults` and `cronjobs`. `defaults` covers Deployment, ReplicaSet, StatefulSet, DaemonSet and Job. Each key holds a full copy of the generated spec. Seen at 1.19.2 with `probe-ivp-no-latest`.

### P4. Enforcement and admission at 1.20.0

P4.1. If no acknowledgement is set, chart `3.10.0` refuses the upgrade from 1.19.2 and counts the legacy resources. The upgrade passes with `upgrade.acknowledgeLegacyPoliciesNotEnforced=true`. Tried: a server-side dry run, then the upgrade.

P4.2. A Pod that an Enforce `ClusterPolicy` denied at 1.19.2 is admitted at 1.20.0. Tried: a Pod without the label `team` in `probe-enforce`.

P4.3. Kyverno 1.20.0 rejects the create of a `ClusterPolicy` and of a `kyverno.io` `PolicyException`. The message of the rejection says that the API stays available for read, list, export and delete.

P4.4. Kyverno 1.20.0 rejects every update of an existing `ClusterPolicy` that was tried: a change of the spec and a change of a label only. A delete was not tried.

P4.5. At 1.19.2, with the exception feature on, a `kyverno.io/v2` `PolicyException` takes effect: the Pod that it exempts is admitted. Tried: `probe-allow-no-team` and a Pod named `excepted-pod`.

### P5. Permissions

P5.1. The built-in `view`, `edit` and `admin` roles hold the same Kyverno read rules, aggregated from the roles of the chart. Seen at 1.19.2.

P5.2. None of the three grants read on `kyverno.io` `policyexceptions`. All three grant read on `policies.kyverno.io` `policyexceptions`. Seen at 1.19.2.

P5.3. `view` grants `get`, `list` and `watch` on `events` in the core group and in `events.k8s.io`. Seen at 1.19.2.

P5.4. A ServiceAccount bound to `view` in two namespaces can list and watch `PolicyReport`, `Policy` and `policies.kyverno.io` `PolicyException` there, and list events there. Seen at 1.19.2 with `probe-audit/probe-reader`.

P5.5. That ServiceAccount cannot list `ClusterPolicy`, `ClusterPolicyReport`, `ImageValidatingPolicy`, `Namespace`, `CustomResourceDefinition` or the events in `default`. It cannot list `kyverno.io` `PolicyException`. Seen at 1.19.2.

P5.6. A `SelfSubjectRulesReview` of that ServiceAccount for one of its namespaces returns `incomplete: false`. It lists `get`, `list` and `watch` on `clusterpolicies` and `clusterpolicyreports`. A cluster-wide list of them is forbidden. So a rules review overstates the access to cluster-scoped kinds. Seen at 1.19.2.

### P6. Freelens

Run on 2026-12-15 in the installed Freelens `2.1.0` app on macOS, not in Freelens dev (see Notes and deviations). The cluster ran Kyverno 1.20.0. The restricted user is the ServiceAccount of P5.4, with a token and the namespace `probe-audit` in its kubeconfig. The admin user is the kubeconfig of the test cluster. The maintainer drove the app, and the agent read the cluster with kubectl. The extension has no page yet, so P6 reads the host's own views.

P6.1. For the restricted user, the Custom Resources tree has no Definitions entry. The entry needs the right to list CRDs (`FL packages/core/src/renderer/components/custom-resource-definitions/sidebar-item.injectable.ts:24`, `FL packages/core/src/common/front-end-routing/routes/cluster/custom-resources/custom-resource-definitions.injectable.ts:17-20`). The tree lists every Kyverno kind that `view` names, the cluster-scoped ones included. It leaves out `GlobalContextEntry` and `kyverno.io` `PolicyException`, which `view` does not name. So the tree follows the rules review of P5.6, not the answer of the list (R7.5, R6.24).

P6.2. For the restricted user, the lists of `ClusterPolicy`, `ClusterCleanupPolicy`, `ImageValidatingPolicy` and `ClusterPolicyReport` show "0 items" and "Item list is empty". A warning icon in the header carries the error in its tooltip. For `ClusterPolicy` it reads `clusterpolicies.kyverno.io is forbidden: ... at the cluster scope`. The admin user sees two `ClusterPolicy` and two `ImageValidatingPolicy` objects. So the host shows a denied kind as an empty list, and only the tooltip tells the two apart (R7.46).

P6.3. On the discovery path, the host lists `ImageValidatingPolicy` at `v1`, the preferred version of its group. The CRD serves `v1`, `v1beta1` and `v1alpha1`, and stores `v1beta1`. The admin Definitions page shows `v1beta1` (R7.3).

P6.4. For the restricted user, the namespaced lists show Name, Namespace and Age only. For the admin user, the same lists add the printer columns of the CRD (R7.6, R7.8). The `Policy` list adds Admission, Background, Ready and Message. The `PolicyReport` list adds Kind, Name, Pass, Fail, Warn, Error and Skip. Tried: `probe-no-latest-tag` and the six reports of `probe-audit`. So the restricted user cannot tell from the report list which resource a report covers, or whether it holds a failure. The admin report list has two columns named "Name", the report and its resource.

P6.5. For the restricted user, the details of a `Policy` show the metadata, a red `Ready` chip and the events. For the admin user, they add the printer columns, the message "policy is not enforced" included (R7.9). Tried: `probe-no-latest-tag`.

P6.6. The tooltip of the chip shows the whole condition: type, status, reason, message and last transition time. The host builds the chips from `status.conditions` (`FL packages/core/src/renderer/components/kube-object-conditions/kube-object-conditions-drawer.tsx:31-43`). The chip shows `Ready=False` without a hover. The restricted user reads the message of Kyverno, "policy is not enforced", only on hover, and not at all in the list.

P6.7. For the restricted user, the details of a `NamespacedImageValidatingPolicy` show no conditions and no state. The policy keeps its conditions in `status.conditionStatus` (P3.5), which the host does not read (`FL packages/core/src/renderer/components/kube-object-conditions/kube-object-conditions-drawer.tsx:31`). Tried: `probe-nivp-registry`.

P6.8. For the restricted user, the details of a `PolicyReport` show its labels and its owner under "Controlled By". They show no summary and no results. Tried: the report of the Pod of `audit-passes`.

P6.9. Without accessible namespaces, the namespace filter of the restricted user offers `probe-audit` only, the namespace of its kubeconfig context (R6.23, `FL packages/core/src/main/cluster/cluster-connection.injectable.ts:659-660`). With `probe-audit` and `probe-enforce` in the accessible namespaces of the cluster, the filter offers both. The list of `NamespacedImageValidatingPolicy` then shows `probe-nivp-registry` in `probe-enforce`.

P6.10. In the details of `probe-no-latest-tag`, the restricted user sees its scan events on the resources of `audit-fails`, with Count 0. In the Workloads overview, it also sees the scan events of the `ImageValidatingPolicy` `probe-ivp-no-latest`, which it cannot list (P6.2). The overview shows their Last Seen as unknown. Their `lastTimestamp` is empty, like `firstTimestamp` and `count` (P1.14).

P6.11. With `probe-enforce` accessible, the details of `probe-nivp-registry` show its blocked request events in that namespace, from `kyverno-admission` (R6.20).

P6.12. Without an extension item, the details stack is the metadata, then the generic item, then the events (R7.10, R7.24). The generic item holds the conditions. If the CRD is known, it holds the printer columns as well. An extension item with a priority below 200 shows between the generic item and the events (R7.13).

P6.13. For a cluster-scoped kind that a namespaced rule names, `kubectl auth can-i list <resource> -n <namespace>` answers yes. Without `-n`, and with `--all-namespaces`, it answers no, which matches the list. Tried: `clusterpolicies` for the restricted user, with `probe-audit` as the namespace of its context. A test of the access to a cluster-scoped kind leaves out `-n`.

## Architecture decisions

- **A1. Renderer only.** All data come from the Kubernetes API, so the extension has no main process code beyond the empty entry. A main process adds messaging for no gain (brief).
- **A2. How the data are reached, in order of preference.**
  1. Watched stores of the Kubernetes API, one model class and store per kind and version, as the template shows. The lists, the details and the Policy section read them.
  2. The event store of the host, shared with Freelens, for the blocked requests view. The store reads the core `v1` view (R4.5, R7.31). There a blocked request is an event with `action: Resource Blocked` and a `reportingComponent` from the closed set of R3.31 (P1.1, P1.9, P1.10, P1.14). The reason `PolicyViolation` alone does not mark one, because the background scan writes it too (P1.8). The view sorts by `eventTime`, because `firstTimestamp` is empty (P1.14).
  3. On-demand lists. If spike S2 shows that watching every report is too slow, the report views use them.

  Known limit of A2.2: `Resource Blocked` does not prove that the API server rejected the request. If a request matches a `Deny` policy, a failing `Audit` policy of the same request gets a blocked event too (R3.46). The spec of the blocked requests view decides how the view words this.
- **A3. What the extension never does.**
  - It never writes to the cluster in `0.1.0`.
  - It never shows the contents of a Secret that a policy or a report refers to.
  - It never reads Kyverno's metrics or other endpoints, and never a service proxy.
  - It never decides from a `SelfSubjectRulesReview` that a user can read a cluster-scoped kind. The review overstates that access (P5.6). A view acts on the answer of the list itself, which the host reports as a failed load.
  - It never parses the message of an event to find the resource or the policy. It reads `involvedObject` and `related` (P1.14).
- **A4. The contracts of Kyverno as typed modules.**
  The types of each kind are written in this repository from the CRD schemas of `K20`. The image kinds also follow `KA20`. Nothing is copied or generated. Three values that are not plain fields get one tested parser each:
  - the `policy` field of a report result: `<name>` for a cluster kind, `<namespace>/<name>` for a namespaced kind (P2.4). A result names no kind or group, so the parser takes the kind from `source` as well.
  - the `timestamp` of a result, `seconds` and `nanos`. At 1.19.2 it holds seconds only (R2.85, R2.106).
  - the rule of a blocked request, which exists only as `[<rule>]` in the message (R3.38, P1.2). If the message does not match that form, the view shows the whole message and no rule.
- **A5. Deprecated forms.** At 1.19.2 and 1.20.0, every version of `ClusterPolicy`, `Policy` and the `kyverno.io` `PolicyException` is deprecated. The views show them with a label, and the extension never generates them.
- **A6. Two kinds named `PolicyException`.** One is in `kyverno.io` and one in `policies.kyverno.io`. Every view that shows either kind shows its group.
- **A7. Kyverno 1.20 is detected from the cluster.**
  Kyverno 1.20 marks every classic policy with `Ready=False` and the reason `Unsupported` (P3.2, P3.3). If any readable classic policy has that condition, the views treat the cluster as Kyverno 1.20 or later. The extension reads no version from a Deployment or an image tag. If no classic policy is readable, the version stays unknown, and the classic pages show the notice of H1 in every case. That notice is true at every release, so the fallback is safe.
- **A8. Compliance counts top-level owners only.**
  If autogen is on, the Pod, the ReplicaSet and the Deployment each carry the same results (P2.1, P2.2). If a controller owns the resource of a result, the compliance rate leaves the result out. So it counts the Deployment and a bare Pod, for example (decision of the maintainer, 2026-12-14). The spec of the overview states how the owner is read and what that costs (S3).

## Status model

- **H1. The states of a classic policy.** The list and the details show one of four states:
  - `Not enforced`: the cluster is Kyverno 1.20 or later (A7), whatever the condition of the policy says. Kyverno 1.20 runs no classic policy (R1.38, P4.2). It is never shown as `Not ready` (decision of the maintainer, 2026-12-14).
  - `Ready`: otherwise, `Ready=True`.
  - `Not ready`: otherwise, `Ready=False`.
  - `Unknown`: no `Ready` condition, or a value outside this set.

  The classic pages show a one-line notice: "Kyverno 1.20 and later do not enforce classic policies, and reject new or changed ones." The text rests on R1.38, R1.42 and P4.2 to P4.4. The spec of the classic lists can reword it.
- **H2. The states of an image policy.** The state comes from `status.conditionStatus.ready`:
  - `true` gives `Ready`, unless admission is on (R2.74) and `WebhookConfigured` is missing. Then the state is `Unknown`, because `ready` counts only the conditions that are present (R2.65).
  - `false` gives `Not ready`.
  - A missing value gives `Unknown`.

  The details list the conditions `WebhookConfigured` and `RBACPermissionsGranted` as they are (P3.5).
- **H3. The result of a rule.** A report result is one of `pass`, `fail`, `warn`, `error` and `skip`. Any other value is `Unknown`, never `pass`.
- **H4. The compliance rate.** The brief defines it as pass divided by the sum of pass, fail and warn, over the results that A8 counts. `error`, `skip` and `Unknown` stay out of the rate and show as counts of their own. With no counted result, the rate is shown as no data, never as 100 percent.
- **H5. The severity of a result.** `severity` is one of `critical`, `high`, `medium`, `low` and `info` (R2.88). Each is shown as it is, in that order. An empty or other value is `Unknown`, and it sorts after `info`.

The model lives in pure functions that the lists, the details, the Policy section and the overview share.

## Spikes

- **S1. A user who cannot list CRDs.** A user with access to some namespaces only cannot list CRDs (P5.5). Freelens then builds the APIs from API discovery (R6.27, R7.3). The spike shows whether the pages of the extension work for that user, and what they show. It runs as probe P6, before the approval of this spec. If P6 does not settle it, the pages say that the user's permissions hide the data. The spec of the classic lists then takes it up.

  Result of P6, 2026-12-15: settled for the host, open for the extension. For such a user, the host shows a denied list as an empty one (P6.2). Its tree offers kinds the user cannot list (P6.1). Its lists and details lose the printer columns (P6.4, P6.5). The message of a classic policy shows only on hover (P6.6), and the host shows no state of an image policy (P6.7, P3.5). The user reaches a second namespace only through the accessible namespaces of the cluster (P6.9). The extension has no page yet, so P6 did not test one. The spec of the classic lists takes up the rest. As the fallback above says, a denied list says that the user's permissions hide the data. The state comes from the model of the extension, not from the host's columns (H1, H2).
- **S2. Load time with 5,000 reports.**
  The brief sets two limits: 3 seconds for the first load of the overview and 200 MB of extra memory in Freelens. If either limit is passed, the report views move to on-demand lists. Assigned to the spec of the overview.
- **S3. The owner of a resource.** How the overview finds whether a controller owns the resource of a report, and what it costs to read. Assigned to the spec of the overview.

## Versions

- Kyverno `v1.19.2` and `v1.20.0`, from the charts `3.9.2` and `3.10.0`. The first release supports these two minor versions.
- The test cluster: kind `v0.33.0` with Kubernetes `v1.37.0`, pinned in `scripts/e2e/versions.yaml`.
- Freelens `v2.1.0`, the release that `engines.freelens` (`^2.1.0`) admits first. Later 2.x releases are not checked.

## Notes and deviations

- 2026-12-14, deviation approved by the maintainer: the Kyverno CLI is not read. The first release is read-only and offers no operation that the CLI performs. The reconnaissance of Kyverno 1.18 in M2 reads it.
- 2026-12-14, decision of the maintainer: probe P6 in Freelens runs before the approval of this spec. It ran on 2026-12-15.
- 2026-12-15, deviation chosen by the maintainer: P6 ran in the installed Freelens `2.1.0` app, not in Freelens dev. The release is the one this spec reads. The maintainer drove the app, and the agent read the test cluster with kubectl only.
- 2026-12-15, decision of the agent: the agent did not drive the installed app, because its profile also lists other clusters of the maintainer.
