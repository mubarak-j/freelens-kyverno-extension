// The report of one namespaced resource, for the Policy section of its details. Kyverno names the report after the
// UID of the resource, in the namespace of the resource. A list with a field selector on that name answers every case
// with its status code: no item means no results, `404` means the kind is not served.

import { classifyProbe } from "./access";

import type { PolicyReport } from "./policyreport/policyreport-v1alpha2";

export type ResourceReport =
  | { state: "loading" }
  | { state: "found"; report: PolicyReport }
  | { state: "none" }
  | { state: "denied" }
  | { state: "not-installed" }
  | { state: "failed"; message: string };

/** The field selector of the report of the resource with this UID. */
export const reportSelector = (uid: string) => `metadata.name=${uid}`;

/** Classifies the settled answer of the list. Returns `undefined` when the signal is aborted, as `classifyProbe`. */
export function classifyResourceReport(
  answer: PromiseSettledResult<PolicyReport[] | null>,
  signal: AbortSignal,
): ResourceReport | undefined {
  const probe = classifyProbe(answer, signal);

  if (probe?.access !== "allowed") {
    return probe && (probe.access === "failed" ? { state: "failed", message: probe.message } : { state: probe.access });
  }

  const report = answer.status === "fulfilled" ? answer.value?.[0] : undefined;

  return report ? { state: "found", report } : { state: "none" };
}
