import { describe, expect, it } from "vitest";
import { getBlockedTime, isBlockedRequest, parseBlockedNote } from "./blocked-request";

import type { Renderer } from "@freelensapp/extensions";

const event = (fields: Partial<Renderer.K8sApi.KubeEvent>) =>
  ({
    metadata: { creationTimestamp: "2026-12-23T19:00:00Z" },
    involvedObject: {},
    ...fields,
  }) as Renderer.K8sApi.KubeEvent;

describe("isBlockedRequest", () => {
  it("takes the action Resource Blocked from a Kyverno source", () => {
    expect(isBlockedRequest(event({ action: "Resource Blocked", reportingComponent: "kyverno-admission" }))).toBe(true);
  });

  it("leaves out the event of a known policy without the action Deny, and keeps an unknown policy", () => {
    const blocked = (uid: string) =>
      event({
        action: "Resource Blocked",
        reportingComponent: "kyverno-admission",
        involvedObject: { uid } as Renderer.K8sApi.KubeEvent["involvedObject"],
      });
    const actions = (uid: string) => ({ audit: ["Audit"], deny: ["Audit", "Deny"] })[uid];

    expect(isBlockedRequest(blocked("audit"), actions)).toBe(false);
    expect(isBlockedRequest(blocked("deny"), actions)).toBe(true);
    expect(isBlockedRequest(blocked("other"), actions)).toBe(true);
  });

  it("leaves out other actions and other sources", () => {
    expect(isBlockedRequest(event({ action: "Resource Passed", reportingComponent: "kyverno-scan" }))).toBe(false);
    expect(isBlockedRequest(event({ action: "Resource Blocked", reportingComponent: "other" }))).toBe(false);
    expect(isBlockedRequest(event({ action: "Resource Blocked" }))).toBe(false);
  });
});

describe("parseBlockedNote", () => {
  it("reads the rule, the result and the message", () => {
    expect(
      parseBlockedNote("Pod probe-enforce/ivp-blocked: [probe-nivp-registry] fail (blocked); Images must come from x."),
    ).toEqual({ rule: "probe-nivp-registry", state: "Fail", message: "Images must come from x." });
  });

  it("reads a cluster-scoped resource, an error and a message with a semicolon", () => {
    expect(parseBlockedNote("Namespace team-c: [check] error (blocked); a; b")).toEqual({
      rule: "check",
      state: "Error",
      message: "a; b",
    });
  });

  it("reads a note without a rule", () => {
    expect(parseBlockedNote("Pod ns/name: fail (blocked); denied")).toEqual({
      rule: undefined,
      state: "Fail",
      message: "denied",
    });
  });

  it("keeps a note in another form as the message", () => {
    expect(parseBlockedNote("something else")).toEqual({ state: "Unknown", message: "something else" });
    expect(parseBlockedNote(undefined)).toEqual({ state: "Unknown", message: "" });
  });
});

describe("getBlockedTime", () => {
  it("prefers eventTime, then the older fields", () => {
    expect(getBlockedTime(event({ eventTime: "2026-12-23T19:21:15.427753Z" }))).toBe("2026-12-23T19:21:15.427753Z");
    expect(getBlockedTime(event({ lastTimestamp: "2026-12-23T19:10:00Z" }))).toBe("2026-12-23T19:10:00Z");
    expect(getBlockedTime(event({}))).toBe("2026-12-23T19:00:00Z");
  });
});
