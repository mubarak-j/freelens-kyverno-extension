import { describe, expect, it } from "vitest";
import { getMatchValues } from "./classic-policy";
import { formatPolicies, getPolicyRef } from "./policy-exception";

describe("getPolicyRef", () => {
  it("reads a name without a slash as a ClusterPolicy", () => {
    expect(getPolicyRef({ policyName: "require-team", ruleNames: [] })).toEqual({
      kind: "ClusterPolicy",
      name: "require-team",
    });
  });

  it("reads NAMESPACE/NAME as a Policy", () => {
    expect(getPolicyRef({ policyName: "team-a/require-team", ruleNames: [] })).toEqual({
      kind: "Policy",
      namespace: "team-a",
      name: "require-team",
    });
  });
});

describe("formatPolicies", () => {
  it("joins the policy names once each", () => {
    expect(
      formatPolicies([
        { policyName: "a", ruleNames: ["r1"] },
        { policyName: "ns/b", ruleNames: ["r2"] },
        { policyName: "a", ruleNames: ["r3"] },
      ]),
    ).toBe("a, ns/b");
  });
});

describe("getMatchValues", () => {
  it("collects one field over any and all, without duplicates", () => {
    const match = {
      any: [{ resources: { kinds: ["Pod"], names: ["a-*"] } }, { resources: { kinds: ["Pod", "Deployment"] } }],
      all: [{ resources: { kinds: ["Job"] } }],
    };

    expect(getMatchValues(match, "kinds")).toEqual(["Pod", "Deployment", "Job"]);
    expect(getMatchValues(match, "names")).toEqual(["a-*"]);
    expect(getMatchValues(match, "namespaces")).toEqual([]);
  });
});
