// @vitest-environment jsdom

import { Renderer } from "@freelensapp/extensions";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PolicyReport } from "../api/policyreport/policyreport-v1alpha2";
import { WorkloadPolicyDetails } from "./workload-policy-details";

const pod = { getId: () => "pod-uid", getNs: () => "team-a" } as Renderer.K8sApi.KubeObject;

const answer = (value: unknown) =>
  vi.spyOn(Renderer.K8sApi.KubeApi.prototype, "list").mockImplementation(() => value as never);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("WorkloadPolicyDetails", () => {
  it("lists the report named after the UID, in the namespace of the resource", async () => {
    const report = new PolicyReport({
      apiVersion: "wgpolicyk8s.io/v1alpha2",
      kind: "PolicyReport",
      metadata: { name: "pod-uid", namespace: "team-a" },
      summary: { fail: 1 },
      results: [{ policy: "no-latest", source: "KyvernoImageValidatingPolicy", result: "fail" }],
    } as never);
    const list = answer(Promise.resolve([report]));

    render(<WorkloadPolicyDetails object={pod} />);

    expect(await screen.findByText(/Pass 0, Fail 1/)).toBeDefined();
    expect(screen.getByText("no-latest")).toBeDefined();
    expect(list.mock.calls[0]?.[0]).toMatchObject({ namespace: "team-a" });
    expect(list.mock.calls[0]?.[1]).toEqual({ fieldSelector: "metadata.name=pod-uid" });
  });

  it("says so when no policy reported a result", async () => {
    answer(Promise.resolve([]));

    render(<WorkloadPolicyDetails object={pod} />);

    expect(await screen.findByText(/No Kyverno policy reported a result/)).toBeDefined();
  });

  it("names the permission when the list is denied", async () => {
    answer(Promise.reject({ code: 403, message: "forbidden" }));

    render(<WorkloadPolicyDetails object={pod} />);

    expect(await screen.findByText(/You cannot list Policy Reports in team-a/)).toBeDefined();
  });

  it("renders nothing when the cluster does not serve the reports", async () => {
    const list = answer(Promise.reject({ code: 404, message: "not found" }));

    const { container } = render(<WorkloadPolicyDetails object={pod} />);

    await vi.waitFor(() => expect(list).toHaveBeenCalled());
    await vi.waitFor(() => expect(container.textContent).toBe(""));
  });
});
