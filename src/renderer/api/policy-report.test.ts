import { describe, expect, it } from "vitest";
import { getPolicyKind, getResultState, getResultTime, type PolicyReportResult } from "./policy-report";

const result = (fields: Partial<PolicyReportResult>): PolicyReportResult => ({ policy: "p", ...fields });

describe("getResultState", () => {
  it("maps each value of the closed set", () => {
    expect(getResultState(result({ result: "pass" }))).toBe("Pass");
    expect(getResultState(result({ result: "fail" }))).toBe("Fail");
    expect(getResultState(result({ result: "skip" }))).toBe("Skip");
  });

  it("is Unknown outside the set or without a value", () => {
    expect(getResultState(result({ result: "toString" as never }))).toBe("Unknown");
    expect(getResultState(result({}))).toBe("Unknown");
  });
});

describe("getPolicyKind", () => {
  it("takes the kind from the source and the scope from a slash in the policy", () => {
    expect(getPolicyKind(result({ source: "kyverno", policy: "a" }))).toBe("ClusterPolicy");
    expect(getPolicyKind(result({ source: "kyverno", policy: "ns/a" }))).toBe("Policy");
    expect(getPolicyKind(result({ source: "KyvernoImageValidatingPolicy", policy: "ns/a" }))).toBe(
      "NamespacedImageValidatingPolicy",
    );
    expect(getPolicyKind(result({ source: "ValidatingAdmissionPolicy", policy: "a" }))).toBe(
      "ValidatingAdmissionPolicy",
    );
  });

  it("is undefined for an unknown source", () => {
    expect(getPolicyKind(result({ source: "other" }))).toBeUndefined();
    expect(getPolicyKind(result({ source: "constructor" }))).toBeUndefined();
    expect(getPolicyKind(result({}))).toBeUndefined();
  });
});

describe("getResultTime", () => {
  it("reads seconds alone, as Kyverno 1.19 writes them", () => {
    expect(getResultTime(result({ timestamp: { seconds: 10 } as never }))?.getTime()).toBe(10_000);
  });

  it("adds the nanoseconds, as Kyverno 1.20 writes them", () => {
    expect(getResultTime(result({ timestamp: { seconds: 10, nanos: 250_000_000 } }))?.getTime()).toBe(10_250);
  });

  it("is undefined without a timestamp", () => {
    expect(getResultTime(result({}))).toBeUndefined();
  });
});
