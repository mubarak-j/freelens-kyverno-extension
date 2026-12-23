// The spec, the status and the per-object logic of `ImageValidatingPolicy` and `NamespacedImageValidatingPolicy` at
// `policies.kyverno.io/v1`, which share one schema. Written from the `openAPIV3Schema` of the CRDs of Kyverno
// `v1.20.0`, with the fields that the views read. `v1beta1` has the same schema. Pure functions, with no markup.

import type { Condition } from "./types";

export type ValidationAction = "Deny" | "Audit" | "Warn";
export type FailurePolicy = "Ignore" | "Fail";

export interface MatchImageReference {
  glob?: string;
  expression?: string;
}

/** Only the name and the kind of an attestor: its keys and certificates stay out of the views. */
export interface Attestor {
  name: string;
  cosign?: object;
  notary?: object;
}

export interface Validation {
  expression: string;
  message?: string;
  messageExpression?: string;
  reason?: string;
}

export interface EvaluationFlag {
  enabled?: boolean;
}

export interface Evaluation {
  admission?: EvaluationFlag;
  background?: EvaluationFlag;
}

export interface ImagePolicySpec {
  attestors: Attestor[];
  evaluation?: Evaluation;
  failurePolicy?: FailurePolicy;
  matchImageReferences?: MatchImageReference[];
  validationActions?: ValidationAction[];
  validations: Validation[];
}

export interface Target {
  group: string;
  version: string;
  resource: string;
  kind: string;
}

export interface AutogenConfig {
  targets?: Target[];
}

export interface ConditionStatus {
  conditions?: Condition[];
  message?: string;
  ready?: boolean;
}

export interface ImagePolicyStatus {
  autogen?: { configs?: Record<string, AutogenConfig> };
  conditionStatus?: ConditionStatus;
}

export interface ImagePolicyObject {
  spec: ImagePolicySpec;
  status?: ImagePolicyStatus;
}

export type ImagePolicyState = "Ready" | "Not ready" | "Unknown";

/** If `evaluation.admission` or `evaluation.background` is absent, Kyverno takes it as on. */
export const isAdmission = (policy: ImagePolicyObject) => policy.spec.evaluation?.admission?.enabled !== false;
export const isBackground = (policy: ImagePolicyObject) => policy.spec.evaluation?.background?.enabled !== false;

/**
 * From `status.conditionStatus.ready`. `ready` counts only the conditions that are present, so a policy in admission
 * without `WebhookConfigured` is `Unknown`, not `Ready`.
 */
export function getImageState(policy: ImagePolicyObject): ImagePolicyState {
  const { ready, conditions = [] } = policy.status?.conditionStatus ?? {};

  if (ready === false) return "Not ready";
  if (ready !== true) return "Unknown";
  if (isAdmission(policy) && !conditions.some((condition) => condition.type === "WebhookConfigured")) {
    return "Unknown";
  }

  return "Ready";
}

/** `conditionStatus.message`, or `undefined` when it is empty. */
export function getImageMessage(policy: ImagePolicyObject): string | undefined {
  return policy.status?.conditionStatus?.message || undefined;
}

/** If `validationActions` is empty, Kyverno uses `Deny`. */
export function getValidationActions(policy: ImagePolicyObject): ValidationAction[] {
  const actions = policy.spec.validationActions ?? [];

  return actions.length > 0 ? actions : ["Deny"];
}

export const getAttestorType = (attestor: Attestor) =>
  attestor.cosign ? "Cosign" : attestor.notary ? "Notary" : "Unknown";

/** The kinds of the generated configurations, without duplicates. */
export function getAutogenKinds(policy: ImagePolicyObject): string[] {
  const configs = Object.values(policy.status?.autogen?.configs ?? {});

  return [...new Set(configs.flatMap((config) => config.targets ?? []).map((target) => target.kind))];
}
