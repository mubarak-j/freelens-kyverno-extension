// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClusterPolicy } from "../api/clusterpolicy/clusterpolicy-v1";
import { ClusterPolicyDetails } from "./classic-policy-details";

import type { Condition, PolicyStatus } from "../api/types";

const ready = (status: Condition["status"], reason: string): Condition => ({
  type: "Ready",
  status,
  reason,
  message: "",
  lastTransitionTime: "2026-12-22T00:00:00Z",
});

const autogen = { rules: [{ name: "autogen-require-labels", match: {} }] };

const clusterPolicy = (status: PolicyStatus) =>
  new ClusterPolicy({
    apiVersion: "kyverno.io/v1",
    kind: "ClusterPolicy",
    metadata: { name: "require-labels", selfLink: "/apis/kyverno.io/v1/clusterpolicies/require-labels" },
    spec: { rules: [{ name: "require-labels", match: { any: [{ resources: { kinds: ["Pod"] } }] }, validate: {} }] },
    status,
  });

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("ClusterPolicyDetails", () => {
  it("hides the generated rules section without generated rules", () => {
    vi.spyOn(ClusterPolicy, "getStore").mockReturnValue({ items: [] } as never);

    render(<ClusterPolicyDetails object={clusterPolicy({ conditions: [ready("True", "Succeeded")] })} />);

    expect(screen.getByText("require-labels")).toBeDefined();
    expect(screen.queryByTestId("generated-rules")).toBeNull();
  });

  it("shows the action of the validate rules, as the list does", () => {
    // The CRD defaults `validationFailureAction` to `Audit`, so the rule's own action has to win.
    const policy = new ClusterPolicy({
      apiVersion: "kyverno.io/v1",
      kind: "ClusterPolicy",
      metadata: { name: "require-labels", selfLink: "/apis/kyverno.io/v1/clusterpolicies/require-labels" },
      spec: {
        validationFailureAction: "Audit",
        rules: [{ name: "require-labels", match: {}, validate: { failureAction: "Enforce" } }],
      },
    });

    vi.spyOn(ClusterPolicy, "getStore").mockReturnValue({ items: [] } as never);

    render(<ClusterPolicyDetails object={policy} />);

    expect(screen.getByText("Action: Enforce", { normalizer: (text) => text.trim() })).toBeDefined();
  });

  it("marks the generated rules as not updated on 1.20", () => {
    // The 1.20 flag comes from another policy of the store: this one still has `Ready=True`, as a failed patch of
    // `kyverno-init` leaves it.
    const unsupported = clusterPolicy({ conditions: [ready("False", "Unsupported")] });

    vi.spyOn(ClusterPolicy, "getStore").mockReturnValue({ items: [unsupported] } as never);

    render(<ClusterPolicyDetails object={clusterPolicy({ conditions: [ready("True", "Succeeded")], autogen })} />);

    const section = screen.getByTestId("generated-rules");

    expect(section.textContent).toContain("autogen-require-labels");
    expect(section.textContent).toContain("Kyverno 1.20 no longer updates them.");
    expect(screen.getByText("Not enforced")).toBeDefined();
  });
});
