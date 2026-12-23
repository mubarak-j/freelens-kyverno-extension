import { describe, expect, it } from "vitest";
import { getCompliance, getComplianceRate, getFailures, type ReportInput } from "./compliance";

import type { PolicyReportResult } from "./policy-report";

const result = (policy: string, outcome: PolicyReportResult["result"], source = "KyvernoImageValidatingPolicy") => ({
  policy,
  result: outcome,
  source,
});

const reports: ReportInput[] = [
  {
    namespace: "team-a",
    resourceId: "deployment",
    results: [result("no-latest", "fail"), result("labels", "pass"), result("team-a/limits", "warn")],
  },
  // The Pod of the Deployment carries the same results, and stays out.
  { namespace: "team-a", resourceId: "pod", results: [result("no-latest", "fail")] },
  {
    namespace: "team-b",
    resourceId: "job",
    results: [result("no-latest", "pass"), result("labels", "error"), result("labels", "skip")],
  },
  { resourceId: "namespace", results: [result("labels", "pass", "kyverno"), result("labels", "nope" as never)] },
];

describe("getComplianceRate", () => {
  it("is pass over pass, fail and warn", () => {
    expect(getComplianceRate({ Pass: 3, Fail: 1, Warn: 0, Error: 5, Skip: 5, Unknown: 5 })).toBe(0.75);
  });

  it("is undefined with no counted result, never 100 percent", () => {
    expect(getComplianceRate({ Pass: 0, Fail: 0, Warn: 0, Error: 2, Skip: 1, Unknown: 0 })).toBeUndefined();
  });
});

describe("getCompliance", () => {
  const compliance = getCompliance(reports, (id) => id === "pod");

  it("counts every state of the top-level resources only", () => {
    expect(compliance.counts).toEqual({ Pass: 3, Fail: 1, Warn: 1, Error: 1, Skip: 1, Unknown: 1 });
    expect(compliance.failingResources).toBe(1);
  });

  it("groups by policy and engine, the most failures first", () => {
    expect(compliance.policies.map((item) => [item.policy, item.kind, getFailures(item.counts)])).toEqual([
      ["no-latest", "ImageValidatingPolicy", 1],
      ["team-a/limits", "NamespacedImageValidatingPolicy", 1],
      ["labels", "ImageValidatingPolicy", 0],
      ["labels", "ClusterPolicy", 0],
    ]);
  });

  it("groups by namespace, with the cluster-scoped resources apart", () => {
    expect(compliance.namespaces.map((item) => [item.namespace, item.failingResources, item.counts.Pass])).toEqual([
      ["team-a", 1, 1],
      [undefined, 0, 1],
      ["team-b", 0, 1],
    ]);
  });
});
