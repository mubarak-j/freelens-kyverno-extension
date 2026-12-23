// The status model and the per-object logic of `ClusterPolicy` and `Policy`. Pure
// functions, with no markup and no color: the views map their results to words and tokens.

import type {
  Condition,
  MatchResources,
  PolicyStatus,
  ResourceDescription,
  Rule,
  Spec,
  ValidationFailureActionOverride,
} from "./types";

/** What both models have in common, so that one function serves either kind. */
export interface ClassicPolicyObject {
  spec: Spec;
  status?: PolicyStatus;
}

export type ClassicPolicyState = "Ready" | "Not ready" | "Not enforced" | "Unknown";

export type RuleType = "Validate" | "Mutate" | "Generate" | "Verify images" | "Unknown";

const NOT_AVAILABLE = "N/A";

function getReadyCondition(policy: ClassicPolicyObject): Condition | undefined {
  return policy.status?.conditions?.find((condition) => condition.type === "Ready");
}

function isUnsupported(policy: ClassicPolicyObject): boolean {
  const ready = getReadyCondition(policy);

  return ready?.status === "False" && ready.reason === "Unsupported";
}

/**
 * The 1.20 flag: true when any of the policies carries `Ready=False` with the reason `Unsupported`, which only
 * Kyverno 1.20 and later write.
 */
export function isKyverno120(policies: readonly ClassicPolicyObject[]): boolean {
  return policies.some(isUnsupported);
}

/** The state of H1. On a cluster with the 1.20 flag, every policy is `Not enforced`, whatever its condition says. */
export function getState(policy: ClassicPolicyObject, kyverno120: boolean): ClassicPolicyState {
  if (kyverno120 || isUnsupported(policy)) {
    return "Not enforced";
  }

  switch (getReadyCondition(policy)?.status) {
    case "True":
      return "Ready";
    case "False":
      return "Not ready";
    default:
      return "Unknown";
  }
}

/** The message of the `Ready` condition, or `undefined` without one. */
export function getMessage(policy: ClassicPolicyObject): string | undefined {
  return getReadyCondition(policy)?.message || undefined;
}

/** The rule type is the one of the four fields that is present. The CRD does not enforce that one is. */
export function getRuleType(rule: Rule): RuleType {
  if (rule.validate) return "Validate";
  if (rule.mutate) return "Mutate";
  if (rule.generate) return "Generate";
  if (rule.verifyImages) return "Verify images";

  return "Unknown";
}

/** `audit` and `enforce` are deprecated forms of `Audit` and `Enforce`. Any other value shows as it is. */
export function normalizeAction(action: string | undefined): string {
  switch (action) {
    case undefined:
    case "":
      return NOT_AVAILABLE;
    case "audit":
      return "Audit";
    case "enforce":
      return "Enforce";
    default:
      return action;
  }
}

/** The action of a validate rule: its own, or else the one of the policy. `N/A` for a rule of another type. */
export function getRuleAction(policy: ClassicPolicyObject, rule: Rule): string {
  if (!rule.validate) {
    return NOT_AVAILABLE;
  }

  return normalizeAction(rule.validate.failureAction || policy.spec.validationFailureAction);
}

/** The action of each image verification entry. Without its own, an entry shows `N/A`: its fallback is not traced. */
export function getImageActions(rule: Rule): string[] {
  return (rule.verifyImages ?? []).map((entry) => normalizeAction(entry.failureAction));
}

/** The Action column: the action of the validate rules, `Mixed` when they differ, `N/A` without a validate rule. */
export function getActionSummary(policy: ClassicPolicyObject): string {
  const actions = new Set(
    (policy.spec.rules ?? []).filter((rule) => rule.validate).map((rule) => getRuleAction(policy, rule)),
  );

  if (actions.size === 0) return NOT_AVAILABLE;
  if (actions.size > 1) return "Mixed";

  return [...actions][0];
}

/** True when the policy or one of its validate rules has overrides per namespace. */
export function hasOverrides(policy: ClassicPolicyObject): boolean {
  return (
    (policy.spec.validationFailureActionOverrides?.length ?? 0) > 0 ||
    (policy.spec.rules ?? []).some((rule) => (rule.validate?.failureActionOverrides?.length ?? 0) > 0)
  );
}

/** One override as a line of text: the action, then the namespaces and the selector it applies to. */
export function formatOverride(override: ValidationFailureActionOverride): string {
  const targets = [...(override.namespaces ?? [])];
  const selector = override.namespaceSelector;
  const labels = Object.entries(selector?.matchLabels ?? {}).map(([key, value]) => `${key}=${value}`);
  const expressions = (selector?.matchExpressions ?? []).map(({ key, operator, values }) =>
    [key, operator, values?.join(",")].filter(Boolean).join(" "),
  );

  if (labels.length > 0 || expressions.length > 0) {
    targets.push(`namespaces matching ${[...labels, ...expressions].join(", ")}`);
  }

  return `${normalizeAction(override.action)} in ${targets.length > 0 ? targets.join(", ") : NOT_AVAILABLE}`;
}

/** The kinds a rule matches, from `resources`, `any` and `all`, or `N/A` for a match that names no kinds. */
/** The values of one field of the resource descriptions of a match, without duplicates, in their order. */
export function getMatchValues(match: MatchResources | undefined, field: keyof ResourceDescription): string[] {
  const { resources, any = [], all = [] } = match ?? {};
  const values = new Set(
    [resources, ...any.map((f) => f.resources), ...all.map((f) => f.resources)].flatMap((r) => r?.[field] ?? []),
  );

  return [...values];
}

export function getRuleKinds(rule: Rule): string {
  return getMatchValues(rule.match, "kinds").join(", ") || NOT_AVAILABLE;
}

/** The names of the generated rules in the status. */
export function getAutogenRuleNames(policy: ClassicPolicyObject): string[] {
  return (policy.status?.autogen?.rules ?? []).map((rule) => rule.name);
}
