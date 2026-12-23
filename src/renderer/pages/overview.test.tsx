// @vitest-environment jsdom

import { Renderer } from "@freelensapp/extensions";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClusterPolicyReport } from "../api/clusterpolicyreport/clusterpolicyreport-v1alpha2";
import { PolicyReport } from "../api/policyreport/policyreport-v1alpha2";
import { FORMULA, OverviewPage } from "./overview";

const context = { contextNamespaces: [] as string[], isLoadingAll: () => true };
const { podsStore } = Renderer.K8sApi as unknown as { podsStore: { items: unknown[] } };

const report = (name: string, results: { policy: string; result: string }[]) =>
  new PolicyReport({
    apiVersion: "wgpolicyk8s.io/v1alpha2",
    kind: "PolicyReport",
    metadata: { name, namespace: "team-a" },
    results: results.map((result) => ({ ...result, source: "KyvernoImageValidatingPolicy" })),
  } as never);

const store = (apiBase: string, items: unknown[]) => ({
  api: { apiBase },
  items,
  contextItems: items,
  loadAll: () => Promise.resolve(items),
  subscribe: () => () => undefined,
});

function serve(reports: unknown[], answer: () => Promise<unknown>) {
  vi.spyOn(PolicyReport, "getStore").mockReturnValue(store(PolicyReport.apiBase, reports) as never);
  vi.spyOn(ClusterPolicyReport, "getStore").mockReturnValue(store(ClusterPolicyReport.apiBase, []) as never);
  vi.spyOn(Renderer.K8sApi.KubeObjectStore.prototype, "context", "get").mockReturnValue(context as never);
  vi.spyOn(Renderer.K8sApi.KubeApi.prototype, "list").mockImplementation(answer as never);
}

const extension = { navigate: vi.fn() } as unknown as Renderer.LensExtension;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  podsStore.items = [];
});

describe("the overview", () => {
  it("leaves out the results of a resource that a controller owns", async () => {
    serve(
      [
        report("deployment-uid", [
          { policy: "no-latest", result: "pass" },
          { policy: "labels", result: "fail" },
        ]),
        report("pod-uid", [{ policy: "labels", result: "fail" }]),
      ],
      () => Promise.resolve([]),
    );
    podsStore.items = [{ getId: () => "pod-uid", metadata: { ownerReferences: [{ controller: true }] } }];

    render(<OverviewPage extension={extension} />);

    expect(await screen.findByText(FORMULA)).toBeDefined();

    const figures = screen.getAllByTestId("overview-figure").map((figure) => figure.textContent);

    expect(figures).toContain("50%Compliance rate");
    expect(figures).toContain("1Fail");
    expect(figures).toContain("1Resources with failures");
  });

  it("shows no data, never 100 percent, without a counted result", async () => {
    serve([], () => Promise.resolve([]));

    render(<OverviewPage extension={extension} />);

    expect((await screen.findAllByTestId("overview-figure"))[0]?.textContent).toBe("No dataCompliance rate");
  });
});
