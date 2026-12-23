// The fields and the per-object logic of `PolicyReport` and `ClusterPolicyReport` at `wgpolicyk8s.io/v1alpha2`, which
// share one schema. Written from the `openAPIV3Schema` of the CRDs of Kyverno `v1.20.0`, which are the same at
// `v1.19.2`, with the fields that the views read. Pure functions, with no markup.

import type { Renderer } from "@freelensapp/extensions";

export type PolicyResult = "pass" | "fail" | "warn" | "error" | "skip";
export type PolicySeverity = "critical" | "high" | "low" | "medium" | "info";

export interface PolicyReportSummary {
  pass?: number;
  fail?: number;
  warn?: number;
  error?: number;
  skip?: number;
}

export interface Timestamp {
  seconds: number;
  nanos: number;
}

export interface PolicyReportResult {
  source?: string;
  policy: string;
  rule?: string;
  resources?: Renderer.K8sApi.ObjectReference[];
  message?: string;
  result?: PolicyResult;
  scored?: boolean;
  properties?: Record<string, string>;
  timestamp?: Timestamp;
  category?: string;
  severity?: PolicySeverity;
}

/** The top-level fields of a report: it has no `spec` and no `status`. */
export interface PolicyReportObject {
  scope?: Renderer.K8sApi.ObjectReference;
  summary?: PolicyReportSummary;
  results?: PolicyReportResult[];
}

export type ResultState = "Pass" | "Fail" | "Warn" | "Error" | "Skip" | "Unknown";

const resultStates: Record<PolicyResult, ResultState> = {
  pass: "Pass",
  fail: "Fail",
  warn: "Warn",
  error: "Error",
  skip: "Skip",
};

/** A value outside the closed set, or none, is `Unknown`. */
export function getResultState(result: PolicyReportResult): ResultState {
  return (result.result && Object.hasOwn(resultStates, result.result) && resultStates[result.result]) || "Unknown";
}

export const summaryKeys = ["pass", "fail", "warn", "error", "skip"] as const;

export const getCount = (report: PolicyReportObject, key: (typeof summaryKeys)[number]) => report.summary?.[key] ?? 0;

// The source of a result names the engine. A `/` in `policy` marks a namespaced policy.
const policyKinds: Record<string, [cluster: string, namespaced?: string]> = {
  kyverno: ["ClusterPolicy", "Policy"],
  KyvernoValidatingPolicy: ["ValidatingPolicy", "NamespacedValidatingPolicy"],
  KyvernoImageValidatingPolicy: ["ImageValidatingPolicy", "NamespacedImageValidatingPolicy"],
  KyvernoMutatingPolicy: ["MutatingPolicy", "NamespacedMutatingPolicy"],
  KyvernoGeneratingPolicy: ["GeneratingPolicy", "NamespacedGeneratingPolicy"],
  ValidatingAdmissionPolicy: ["ValidatingAdmissionPolicy"],
  MutatingAdmissionPolicy: ["MutatingAdmissionPolicy"],
};

/** The kind of the policy of a result, or `undefined` for a source outside the set. */
export function getPolicyKind(result: PolicyReportResult): string | undefined {
  const kinds = result.source && Object.hasOwn(policyKinds, result.source) ? policyKinds[result.source] : undefined;

  return result.policy.includes("/") ? kinds?.[1] : kinds?.[0];
}

/** Kyverno 1.19 writes seconds only, and 1.20 adds nanoseconds. */
export function getResultTime(result: PolicyReportResult): Date | undefined {
  const { seconds, nanos = 0 } = result.timestamp ?? {};

  return typeof seconds === "number" ? new Date(seconds * 1000 + Math.floor(nanos / 1e6)) : undefined;
}
