// The spec and status of `ClusterPolicy` and `Policy` at `kyverno.io/v1`, which share one schema. Written from the
// `openAPIV3Schema` of the CRDs of Kyverno `v1.20.0`, with the fields that the views read and what they need. The
// `kyverno.io` `PolicyException` shares `MatchResources`.

import type { Renderer } from "@freelensapp/extensions";

/** `spec.validationFailureAction`, with its deprecated lowercase forms. */
export type ValidationFailureAction = "audit" | "enforce" | "Audit" | "Enforce";

/** `failureAction` of a validate rule or of an image verification. */
export type FailureAction = "Audit" | "Enforce";

export interface ValidationFailureActionOverride {
  action?: ValidationFailureAction;
  namespaces?: string[];
  namespaceSelector?: Renderer.K8sApi.LabelSelector;
}

export interface ResourceDescription {
  kinds?: string[];
  names?: string[];
  namespaces?: string[];
}

export interface ResourceFilter {
  resources?: ResourceDescription;
}

export interface MatchResources {
  any?: ResourceFilter[];
  all?: ResourceFilter[];
  resources?: ResourceDescription;
}

export interface Validation {
  failureAction?: FailureAction;
  failureActionOverrides?: ValidationFailureActionOverride[];
}

export interface ImageVerification {
  failureAction?: FailureAction;
}

export interface Rule {
  name: string;
  match: MatchResources;
  validate?: Validation;
  mutate?: object;
  generate?: object;
  verifyImages?: ImageVerification[];
}

export interface Spec {
  admission?: boolean;
  background?: boolean;
  rules?: Rule[];
  validationFailureAction?: ValidationFailureAction;
  validationFailureActionOverrides?: ValidationFailureActionOverride[];
}

export type ConditionStatus = "True" | "False" | "Unknown";

export interface Condition {
  type: string;
  status: ConditionStatus;
  reason: string;
  message: string;
  lastTransitionTime: string;
  observedGeneration?: number;
}

export interface AutogenStatus {
  rules?: Rule[];
}

export interface PolicyStatus {
  autogen?: AutogenStatus;
  conditions?: Condition[];
}
