# Checklist

The pitfalls to check while you build a feature. Each one cost time once. If a new pitfall costs time and will recur, add it here in the same pull request. The states and the shared decisions are in `ARCHITECTURE.md`.

## Types and API versions

- The API server fills the CRD defaults on every read. Do not show a default as a choice that the user made.
- For a classic policy, read the action of each rule with a `validate` part first. The policy-level `validationFailureAction` defaults to `Audit`, so it alone can disagree with the rules.
- The image kinds serve `v1` and `v1beta1`, and store `v1beta1`. If a feature matches an API version, such as `regarding.apiVersion` of an event, expect `v1beta1`.
- No Kyverno CRD has a conversion webhook. So the definitions cluster serves every version without a controller, and can test each one.
- The `kyverno.io` `PolicyException` has no status and no printer columns. Its `policyName` is `NAMESPACE/NAME` for a `Policy` and `NAME` for a `ClusterPolicy`.
- The `ruleNames` of a `kyverno.io` `PolicyException` hold wildcard patterns, not exact names.
- The report kinds are `wgpolicyk8s.io/v1alpha2` only. If a reports server serves them, their CRDs are absent, so detect the kind from the served API group.
- If `openreports.enabled` is on, Kyverno writes `openreports.io` `Report` and `ClusterReport`, and no `wgpolicyk8s.io` reports. The default is off.

## Status

- The image kinds keep their status in `status.conditionStatus`, not in `status.conditions`. So the host shows no state for them, and the extension reads the field itself.
- The image kinds have the conditions `WebhookConfigured` and `RBACPermissionsGranted`, with the reasons `Succeeded` or `Failed`. They have no `Ready` condition.
- `conditionStatus.message` is always present, as an empty string at least. Treat an empty message as no message.
- If an image policy omits `evaluation.admission` or `evaluation.background`, Kyverno takes it as on. If `validationActions` is empty, Kyverno uses `Deny`.
- If a value is outside its closed set, or the status is missing, show `Unknown`. Never map an unexpected value to `Ready` or `pass`.
- If a count also exists in the spec, read it from the spec. On Kyverno 1.20, `status.rulecount` of a classic policy keeps old values or is absent.

## Kyverno 1.19 and 1.20

- Kyverno 1.20 runs no `kyverno.io` policy or exception. It rejects every create and update of these kinds, even of a label, but allows read and delete.
- On 1.20, the report aggregator drops every result with the source `kyverno`. So results of classic policies exist on 1.19 only.
- The `timestamp` of a report result holds seconds on 1.19, and seconds with nanoseconds on 1.20. The parser takes both forms.
- For a `ValidatingPolicy` result, `rule` is absent on 1.19 and is `validation` on 1.20. Before you trust a field of a CEL kind, compare both releases.
- Classic autogen rules are in `status.autogen.rules`, named `autogen-<rule>` or `autogen-cronjob-<rule>`. On 1.20 nothing updates them.
- The autogen of an image kind is in `status.autogen.configs`, with the keys `defaults`, `cronjobs` and `extract`. If `matchConstraints` is not a plain Pod match, the map is empty.

## Reports and events

- A report has the UID of its resource as its name, and its `scope` points at that resource. If no policy matches a resource, it has no report, so a `404` means no results.
- A report result names no kind of its policy. Take the kind from `source` and from the `/` in `policy`, which marks a namespaced policy.
- A result does not say whether the policy audits or enforces. If a policy blocked a request, the resource does not exist, so it has no report.
- In a blocked request event, the rule exists only as `[<rule>]` in the note.
- If a request matches a `Deny` policy, Kyverno marks the failing `Audit` policies of that request as blocked, even when it admits the request. In a demo or a fixture, keep the `Deny` policy away from the objects that fail an `Audit` policy, for example with an `objectSelector`.
- Kubernetes keeps events for one hour by default. So the blocked requests that `pnpm e2e:cluster:up` sends expire, and `TESTING.md` has the commands that send new ones.
- Kyverno puts the event of a blocked request on the policy, not on the resource. For a cluster policy, the event is in `default`, so a user with some namespaces never sees it.

## Access and the host

- If the API server denies a list, the store of the host looks empty and loaded. So each page probes its access with its own `limit: 1` list request.
- Classify the probe by status code. `403` is denied, `404` is not installed, any other answer is failed, and an aborted probe is ignored.
- `kubectl auth can-i -n` overstates the access to a cluster-scoped kind, as a rules review does. Test access with a real list as the restricted user.
- For a namespaced kind, the host lists the whole cluster in one case only: it knows several namespaces, all are selected, and no accessible namespaces are set. Otherwise it lists each namespace, and the probe must do the same.
- If a namespaced probe fails in some namespaces only, keep the objects that the user can read, and name the denied namespaces.
- If a user cannot list CRDs, the host shows no printer columns. So the extension computes its own columns and states.
- The view role of the chart grants read on every `policies.kyverno.io` kind and on the `wgpolicyk8s.io` reports. It grants no read on the `kyverno.io` `PolicyException`, so most users get a `403` there.
- If `loadAll` of a store fails, it does not throw. A `try` around it turns a denied list into "no data" without a notice.

## Host components

- The `Table` of the host renders only the children whose type is `TableRow` itself. A component that returns rows renders nothing, so build the rows with a plain function. The unit test stub renders such a component, so only a check in Freelens shows the gap.

- The host wraps each registered page in `observer`, and rejects a page that already is one. The error skips every route of the extension, so no sidebar entry opens a page. Keep the registered `Page` a plain function, with the observers inside it.
- In a list of the host, the middle of a row can be the link of the Namespace column. A click there sets the namespace filter and opens no details, so a check over CDP clicks the name cell.
- If the root window shows a cluster, its URL holds the ID of the cluster too. So a check over CDP finds the cluster frame by its host name, `<clusterId>.renderer.freelens.app`.
- After a restart, the host selects the namespace `default` again, not all namespaces. A measure in a fresh profile sets `selected_namespaces` to `[]` in `lens-local-storage/<clusterId>.json` before the start.
- A list that passes `items` of two stores gets the item count of its main store only. The header hook `customizeHeader` of the page runs after the host's own hook, which wraps the count in a fragment with the load errors.

## After each release

- `npm view @mubarak-j/freelens-kyverno-extension dist-tags` shows the new version under `latest`.
- The npm tarball is, byte for byte, the tarball of the GitHub release, and its SHA-256 matches its `.sha256`.
- `gh attestation verify` passes for the tarball and both SBOMs.
- `npm audit signatures` verifies the provenance of the version.
- In the official Freelens 2.2.0 with a fresh profile, the package installs by name, and the views work with no error in either process.
- The notes of the GitHub release say what changed for the user. The workflow leaves them empty, so add them by hand.
- The Renovate of the marketplace proposes the new version. Its `sha256` and `provenance` are right.
