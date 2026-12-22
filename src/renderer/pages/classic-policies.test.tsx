// @vitest-environment jsdom

import { Renderer } from "@freelensapp/extensions";
import { cleanup, render, screen, within } from "@testing-library/react";
import { compile } from "sass-embedded";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClusterPolicy } from "../api/clusterpolicy/clusterpolicy-v1";
import { Policy } from "../api/policy/policy-v1";
import { ClusterPoliciesPage, NOTICE, PoliciesPage } from "./classic-policies";

const status = (code: number, message = "denied") => ({ kind: "Status", code, message });

// The page keeps the first `context` it reads, so every test changes this one object.
const context = { contextNamespaces: [] as string[], isLoadingAll: () => context.contextNamespaces.length === 0 };

function serve(model: typeof ClusterPolicy | typeof Policy, items: unknown[], namespaces: string[] = []) {
  // The store of the host has no `context`: the page reads it from a store of the extension API.
  context.contextNamespaces = namespaces;

  vi.spyOn(model, "getStore").mockReturnValue({ items } as never);
  vi.spyOn(Renderer.K8sApi.KubeObjectStore.prototype, "context", "get").mockReturnValue(context as never);
}

// Answers the probe: `answer` gets the namespace of each request, `undefined` at the cluster scope.
function answerProbe(answer: (namespace: string | undefined) => Promise<unknown>) {
  vi.spyOn(Renderer.K8sApi.KubeApi.prototype, "list").mockImplementation(((options?: { namespace?: string }) =>
    answer(options?.namespace)) as never);
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the classic policy pages", () => {
  it("shows the notice on an empty list", async () => {
    serve(ClusterPolicy, []);
    answerProbe(() => Promise.resolve([]));

    render(<ClusterPoliciesPage />);

    expect(await screen.findByTestId("list")).toBeDefined();
    expect(screen.getByTestId("classic-policies-notice").textContent).toContain(NOTICE);
    expect(screen.queryAllByTestId("row")).toHaveLength(0);
  });

  it("shows N/A for a policy without a message", async () => {
    serve(ClusterPolicy, [
      new ClusterPolicy({
        apiVersion: "kyverno.io/v1",
        kind: "ClusterPolicy",
        metadata: { name: "no-status", selfLink: "/apis/kyverno.io/v1/clusterpolicies/no-status" },
        spec: { rules: [] },
      }),
    ]);
    answerProbe(() => Promise.resolve([]));

    render(<ClusterPoliciesPage />);

    const row = await screen.findByTestId("row");

    expect(within(row).getByText("no-status")).toBeDefined();
    expect(within(row).getAllByText("N/A")).toHaveLength(2); // the Action column and the Message column
    expect(within(row).getByText("Unknown")).toBeDefined();
  });

  it("puts each cell under its header on both pages", async () => {
    answerProbe(() => Promise.resolve([]));

    for (const [model, Page, namespace] of [
      [ClusterPolicy, ClusterPoliciesPage, undefined],
      [Policy, PoliciesPage, "team-a"],
    ] as const) {
      serve(model, [
        new model({
          apiVersion: "kyverno.io/v1",
          kind: model.kind,
          metadata: { name: "columns", namespace, selfLink: `${model.apiBase}/columns` },
          spec: { rules: [] },
        } as never),
      ]);

      const { unmount } = render(<Page />);
      const row = await screen.findByTestId("row");
      const column = (text: string) =>
        within(row).getByText(text).closest("[data-column]")?.getAttribute("data-column");

      expect(column("columns")).toBe("Name");
      expect(column("Unknown")).toBe("State");
      expect(column("age")).toBe("Age");
      unmount();
      vi.restoreAllMocks();
      answerProbe(() => Promise.resolve([]));
    }
  });

  it("shows the restricted state", async () => {
    serve(ClusterPolicy, []);
    answerProbe(() => Promise.reject(status(403)));

    render(<ClusterPoliciesPage />);

    expect((await screen.findByTestId("classic-policies-message")).textContent).toBe(
      "You cannot list Cluster Policies. Listing them takes the permission list on clusterpolicies.kyverno.io at the cluster scope.",
    );
    expect(screen.queryByTestId("list")).toBeNull();
  });

  it("shows the partial state with the denied namespaces", async () => {
    serve(
      Policy,
      [
        new Policy({
          apiVersion: "kyverno.io/v1",
          kind: "Policy",
          metadata: {
            name: "team-a-policy",
            namespace: "team-a",
            selfLink: "/apis/kyverno.io/v1/namespaces/team-a/policies/team-a-policy",
          },
          spec: {},
        }),
      ],
      ["team-a", "team-c"],
    );
    answerProbe((namespace) => (namespace === "team-c" ? Promise.reject(status(403)) : Promise.resolve([])));

    render(<PoliciesPage />);

    expect((await screen.findByTestId("classic-policies-partial")).textContent).toContain(
      "You cannot list Policies in team-c.",
    );
    expect(within(screen.getByTestId("row")).getByText("team-a-policy")).toBeDefined();
  });

  it("shows the not installed state", async () => {
    vi.spyOn(ClusterPolicy, "getStore").mockImplementation(() => {
      throw new Error("not registered");
    });
    answerProbe(() => Promise.reject(status(404)));

    render(<ClusterPoliciesPage />);

    expect((await screen.findByTestId("classic-policies-message")).textContent).toContain(
      "The Kyverno definitions are not in the cluster",
    );
  });

  it("shows the failed state with its message", async () => {
    serve(ClusterPolicy, []);
    answerProbe(() => Promise.reject(status(500, "etcd is down")));

    render(<ClusterPoliciesPage />);

    expect((await screen.findByTestId("classic-policies-message")).textContent).toBe(
      "The check of the access to Cluster Policies failed: etcd is down",
    );
  });

  it("keeps every cell to one line", () => {
    // Vitest runs from the root of the repository.
    const { css } = compile("src/renderer/pages/classic-policies.module.scss");
    const cellRule = css.match(/\.list :global\(\.TableCell\) \{([^}]*)\}/);

    expect(cellRule?.[1]).toMatch(/white-space: nowrap;/);
    expect(cellRule?.[1]).toMatch(/overflow: hidden;/);
    expect(cellRule?.[1]).toMatch(/text-overflow: ellipsis;/);
  });
});
