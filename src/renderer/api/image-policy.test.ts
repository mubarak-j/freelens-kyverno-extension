import { describe, expect, it } from "vitest";
import {
  getAutogenKinds,
  getImageMessage,
  getImageState,
  getValidationActions,
  type ImagePolicyObject,
  type ImagePolicySpec,
  isAdmission,
  isBackground,
} from "./image-policy";

import type { Condition } from "./types";

const condition = (type: string): Condition => ({
  type,
  status: "True",
  reason: "Succeeded",
  message: "",
  lastTransitionTime: "2026-12-23T00:00:00Z",
});

const policy = (status?: ImagePolicyObject["status"], spec: Partial<ImagePolicySpec> = {}): ImagePolicyObject => ({
  spec: { attestors: [], validations: [], ...spec },
  status,
});

describe("getImageState", () => {
  it("reads ready true with WebhookConfigured as Ready", () => {
    expect(
      getImageState(policy({ conditionStatus: { ready: true, conditions: [condition("WebhookConfigured")] } })),
    ).toBe("Ready");
  });

  it("reads ready false as Not ready", () => {
    expect(getImageState(policy({ conditionStatus: { ready: false } }))).toBe("Not ready");
  });

  it("reads a missing status as Unknown", () => {
    expect(getImageState(policy())).toBe("Unknown");
  });

  it("reads ready true without WebhookConfigured as Unknown while admission is on", () => {
    const status = { conditionStatus: { ready: true, conditions: [condition("RBACPermissionsGranted")] } };

    expect(getImageState(policy(status))).toBe("Unknown");
    expect(getImageState(policy(status, { evaluation: { admission: { enabled: false } } }))).toBe("Ready");
  });
});

describe("the defaults of Kyverno", () => {
  it("takes a missing evaluation flag as on", () => {
    expect(isAdmission(policy())).toBe(true);
    expect(isBackground(policy(undefined, { evaluation: { background: { enabled: false } } }))).toBe(false);
  });

  it("uses Deny for empty validation actions", () => {
    expect(getValidationActions(policy(undefined, { validationActions: [] }))).toEqual(["Deny"]);
    expect(getValidationActions(policy(undefined, { validationActions: ["Audit", "Warn"] }))).toEqual([
      "Audit",
      "Warn",
    ]);
  });

  it("treats an empty message as no message", () => {
    expect(getImageMessage(policy({ conditionStatus: { message: "" } }))).toBeUndefined();
  });
});

describe("getAutogenKinds", () => {
  it("collects the kinds of every configuration once", () => {
    const target = (kind: string) => ({ group: "apps", version: "v1", resource: `${kind.toLowerCase()}s`, kind });

    expect(
      getAutogenKinds(
        policy({
          autogen: {
            configs: {
              defaults: { targets: [target("Deployment"), target("Job")] },
              cronjobs: { targets: [target("CronJob"), target("Job")] },
            },
          },
        }),
      ),
    ).toEqual(["Deployment", "Job", "CronJob"]);
  });
});
