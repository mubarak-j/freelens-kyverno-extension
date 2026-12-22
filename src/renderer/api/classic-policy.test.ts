import { describe, expect, it } from "vitest";
import {
  type ClassicPolicyObject,
  getActionSummary,
  getImageActions,
  getRuleAction,
  getRuleKinds,
  getRuleType,
  getState,
  hasOverrides,
  isKyverno120,
  normalizeAction,
} from "./classic-policy";

import type { Condition, Rule, Spec } from "./types";

const ready = (status: Condition["status"], reason = "Succeeded"): Condition => ({
  type: "Ready",
  status,
  reason,
  message: "",
  lastTransitionTime: "2026-12-22T00:00:00Z",
});

const withConditions = (...conditions: Condition[]): ClassicPolicyObject => ({ spec: {}, status: { conditions } });

const rule = (fields: Partial<Rule>): Rule => ({ name: "rule", match: {}, ...fields });

const policy = (spec: Spec): ClassicPolicyObject => ({ spec });

describe("getState", () => {
  it("classifies Ready=True as Ready", () => {
    expect(getState(withConditions(ready("True")), false)).toBe("Ready");
  });

  it("classifies Ready=False with Failed as Not ready", () => {
    expect(getState(withConditions(ready("False", "Failed")), false)).toBe("Not ready");
  });

  it("classifies Unsupported as Not enforced", () => {
    expect(getState(withConditions(ready("False", "Unsupported")), false)).toBe("Not enforced");
  });

  it("classifies a policy without status as Unknown", () => {
    expect(getState({ spec: {} }, false)).toBe("Unknown");
  });

  it("classifies an unknown status value as Unknown", () => {
    expect(getState(withConditions(ready("Unknown")), false)).toBe("Unknown");
    expect(getState(withConditions({ ...ready("True"), status: "Maybe" as Condition["status"] }), false)).toBe(
      "Unknown",
    );
  });

  it("classifies Ready=True as Not enforced with the 1.20 flag", () => {
    expect(getState(withConditions(ready("True")), true)).toBe("Not enforced");
  });
});

describe("isKyverno120", () => {
  it("sets the 1.20 flag for one Unsupported policy among others", () => {
    expect(
      isKyverno120([withConditions(ready("True")), withConditions(ready("False", "Unsupported")), { spec: {} }]),
    ).toBe(true);
  });

  it("clears the 1.20 flag without an Unsupported policy", () => {
    expect(isKyverno120([withConditions(ready("True")), withConditions(ready("False", "Failed"))])).toBe(false);
  });

  it("clears the 1.20 flag for an empty list", () => {
    expect(isKyverno120([])).toBe(false);
  });
});

describe("rules", () => {
  it("reads the type of each rule", () => {
    expect(getRuleType(rule({ validate: {} }))).toBe("Validate");
    expect(getRuleType(rule({ mutate: {} }))).toBe("Mutate");
    expect(getRuleType(rule({ generate: {} }))).toBe("Generate");
    expect(getRuleType(rule({ verifyImages: [] }))).toBe("Verify images");
  });

  it("reads Unknown for a rule without a type field", () => {
    expect(getRuleType(rule({}))).toBe("Unknown");
  });

  it("reads the action of a validate rule", () => {
    const own = rule({ validate: { failureAction: "Enforce" } });

    expect(getRuleAction(policy({ validationFailureAction: "Audit", rules: [own] }), own)).toBe("Enforce");
  });

  it("falls back to the action of the policy", () => {
    const inherited = rule({ validate: {} });

    expect(getRuleAction(policy({ validationFailureAction: "Enforce", rules: [inherited] }), inherited)).toBe(
      "Enforce",
    );
  });

  it("normalizes the lowercase actions", () => {
    expect(normalizeAction("audit")).toBe("Audit");
    expect(normalizeAction("enforce")).toBe("Enforce");
    expect(normalizeAction("Block")).toBe("Block");
  });

  it("reads N/A for a rule without a validate part", () => {
    const mutate = rule({ mutate: {} });

    expect(getRuleAction(policy({ validationFailureAction: "Enforce", rules: [mutate] }), mutate)).toBe("N/A");
  });

  it("reads the action of each image verification entry", () => {
    expect(
      getImageActions(rule({ verifyImages: [{ failureAction: "Enforce" }, {}, { failureAction: "Audit" }] })),
    ).toEqual(["Enforce", "N/A", "Audit"]);
  });

  it("reads the kinds from resources, any and all", () => {
    expect(
      getRuleKinds(
        rule({
          match: {
            resources: { kinds: ["Pod"] },
            any: [{ resources: { kinds: ["Deployment", "Pod"] } }],
            all: [{ resources: { kinds: ["Job"] } }],
          },
        }),
      ),
    ).toBe("Pod, Deployment, Job");
  });

  it("reads N/A for a match without kinds", () => {
    expect(getRuleKinds(rule({ match: { any: [{}] } }))).toBe("N/A");
  });
});

describe("the Action column", () => {
  it("summarizes Enforce, Audit, Mixed and N/A for the Action column", () => {
    const enforce = rule({ validate: { failureAction: "Enforce" } });
    const audit = rule({ validate: { failureAction: "Audit" } });
    const inherited = rule({ validate: {} });
    const mutate = rule({ mutate: {} });

    expect(getActionSummary(policy({ rules: [enforce, mutate] }))).toBe("Enforce");
    expect(getActionSummary(policy({ validationFailureAction: "audit", rules: [inherited] }))).toBe("Audit");
    expect(getActionSummary(policy({ rules: [enforce, audit] }))).toBe("Mixed");
    expect(getActionSummary(policy({ rules: [mutate] }))).toBe("N/A");
  });

  it("marks a policy with overrides", () => {
    expect(hasOverrides(policy({ validationFailureActionOverrides: [{ action: "Audit", namespaces: ["a"] }] }))).toBe(
      true,
    );
    expect(
      hasOverrides(policy({ rules: [rule({ validate: { failureActionOverrides: [{ action: "Enforce" }] } })] })),
    ).toBe(true);
    expect(hasOverrides(policy({ rules: [rule({ validate: {} })] }))).toBe(false);
  });
});
