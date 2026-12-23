// @vitest-environment jsdom

import { Renderer } from "@freelensapp/extensions";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClusterPolicyReport } from "../api/clusterpolicyreport/clusterpolicyreport-v1alpha2";
import { PolicyReport } from "../api/policyreport/policyreport-v1alpha2";
import { OPENREPORTS_NOTICE, PolicyReportsPage } from "./policy-reports";

const context = { contextNamespaces: [] as string[], isLoadingAll: () => true };

const report = (kind: string, name: string, namespace?: string) => {
  const model = namespace ? PolicyReport : ClusterPolicyReport;

  return new model({
    apiVersion: "wgpolicyk8s.io/v1alpha2",
    kind: model.kind,
    metadata: { name: `uid-${name}`, namespace, selfLink: `${model.apiBase}/${name}` },
    scope: { kind, name, namespace },
    summary: { pass: 1, fail: 2, warn: 0, error: 0, skip: 3 },
  } as never);
};

// Serves the store of each kind, and answers every list request the same way: the probes and the openreports.io check.
function serve(items: { cluster: unknown[]; namespaced: unknown[] }, answer: () => Promise<unknown>) {
  vi.spyOn(ClusterPolicyReport, "getStore").mockReturnValue({ items: [], contextItems: items.cluster } as never);
  vi.spyOn(PolicyReport, "getStore").mockReturnValue({ items: [], contextItems: items.namespaced } as never);
  vi.spyOn(Renderer.K8sApi.KubeObjectStore.prototype, "context", "get").mockReturnValue(context as never);
  vi.spyOn(Renderer.K8sApi.KubeApi.prototype, "list").mockImplementation(answer as never);
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the policy reports page", () => {
  it("lists both kinds, the cluster-scoped ones first, with the resource and the counts", async () => {
    serve({ cluster: [report("Namespace", "team-a")], namespaced: [report("Pod", "web", "team-a")] }, () =>
      Promise.resolve([]),
    );

    render(<PolicyReportsPage />);

    const rows = await screen.findAllByTestId("row");

    const cell = (row: HTMLElement, column: string) => row.querySelector(`[data-column="${column}"]`)?.textContent;

    expect(rows.map((row) => [cell(row, "Kind"), cell(row, "Resource"), cell(row, "Namespace")])).toEqual([
      ["Namespace", "team-a", "Cluster"],
      ["Pod", "web", "team-a"],
    ]);
    expect(["Pass", "Fail", "Warn", "Error", "Skip"].map((column) => cell(rows[1], column))).toEqual([
      "1",
      "2",
      "0",
      "0",
      "3",
    ]);
    expect(screen.queryByTestId("page-notice")).toBeNull();
  });

  it("shows the openreports.io notice when the cluster holds such a report", async () => {
    serve({ cluster: [], namespaced: [] }, () => Promise.resolve([{}]));

    render(<PolicyReportsPage />);

    expect((await screen.findByTestId("page-notice")).textContent).toBe(OPENREPORTS_NOTICE);
  });
});
