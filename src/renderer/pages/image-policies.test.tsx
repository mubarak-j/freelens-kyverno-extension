// @vitest-environment jsdom

import { Renderer } from "@freelensapp/extensions";
import { cleanup, render, screen, within } from "@testing-library/react";
import { createElement, Fragment } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ImageValidatingPolicy } from "../api/imagevalidatingpolicy/imagevalidatingpolicy-v1";
import { NamespacedImageValidatingPolicy } from "../api/namespacedimagevalidatingpolicy/namespacedimagevalidatingpolicy-v1";
import { ImageValidatingPoliciesPage, orderByScope, replaceTotal } from "./image-policies";

const context = { contextNamespaces: [] as string[], isLoadingAll: () => true };
const status = (code: number) => ({ kind: "Status", code, message: "denied" });

const policy = (name: string, namespace?: string) => {
  const model = namespace ? NamespacedImageValidatingPolicy : ImageValidatingPolicy;

  return new model({
    apiVersion: "policies.kyverno.io/v1",
    kind: model.kind,
    metadata: { name, namespace, selfLink: `${model.apiBase}/${name}` },
    spec: { attestors: [], validations: [] },
  } as never);
};

// Serves the store of each kind, and answers every probe the same way.
function serve(items: { cluster: unknown[]; namespaced: unknown[] }, answer: () => Promise<unknown>) {
  vi.spyOn(ImageValidatingPolicy, "getStore").mockReturnValue({ items: [], contextItems: items.cluster } as never);
  vi.spyOn(NamespacedImageValidatingPolicy, "getStore").mockReturnValue({
    items: [],
    contextItems: items.namespaced,
  } as never);
  vi.spyOn(Renderer.K8sApi.KubeObjectStore.prototype, "context", "get").mockReturnValue(context as never);
  vi.spyOn(Renderer.K8sApi.KubeApi.prototype, "list").mockImplementation(answer as never);
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the image validating policies page", () => {
  it("lists both kinds, the cluster-scoped ones first with a Cluster label", async () => {
    serve({ cluster: [policy("cluster-a")], namespaced: [policy("team-a-policy", "team-a")] }, () =>
      Promise.resolve([]),
    );

    render(<ImageValidatingPoliciesPage />);

    const rows = await screen.findAllByTestId("row");

    expect(rows.map((row) => row.firstChild?.textContent)).toEqual(["cluster-a", "team-a-policy"]);
    expect(within(rows[0]).getByText("Cluster")).toBeDefined();
    expect(within(rows[1]).getByText("team-a")).toBeDefined();
  });

  it("lists the readable kind and names the denied one", async () => {
    serve({ cluster: [policy("cluster-a")], namespaced: [] }, () => Promise.resolve([]));
    // The page probes the namespaced kind first, then the cluster-scoped kind.
    vi.mocked(Renderer.K8sApi.KubeApi.prototype.list)
      .mockImplementationOnce((() => Promise.resolve([])) as never)
      .mockImplementationOnce((() => Promise.reject(status(403))) as never);

    render(<ImageValidatingPoliciesPage />);

    expect((await screen.findByTestId("page-kind")).textContent).toBe(
      "You cannot list Image Validating Policies. Listing them takes the permission list on imagevalidatingpolicies.policies.kyverno.io at the cluster scope.",
    );
    expect(screen.queryAllByTestId("row")).toHaveLength(0);
  });

  it("shows one message per kind when neither can be listed", async () => {
    serve({ cluster: [], namespaced: [] }, () => Promise.reject(status(403)));

    render(<ImageValidatingPoliciesPage />);

    expect(await screen.findAllByTestId("page-message")).toHaveLength(2);
    expect(screen.queryByTestId("list")).toBeNull();
  });
});

describe("replaceTotal", () => {
  it("replaces the plain count", () => {
    expect(replaceTotal("1 item", 3)).toBe("3 items");
    expect(replaceTotal("0 items", 1)).toBe("1 item");
  });

  it("replaces only the total of the filtered count", () => {
    const info = createElement(Fragment, null, createElement("a", null, "Filtered"), ": 2 / 1");
    const { container } = render(<>{replaceTotal(info, 3)}</>);

    expect(container.textContent).toBe("Filtered: 2 / 3");
  });

  it("finds the count inside the fragment that the host adds", () => {
    const info = createElement(Fragment, null, "1 item", createElement("span", null, "load errors"));
    const { container } = render(<>{replaceTotal(info, 3)}</>);

    expect(container.textContent).toBe("3 itemsload errors");
  });
});

describe("orderByScope", () => {
  it("puts the cluster-scoped items first and keeps the order within each scope", () => {
    const items = [policy("b", "ns"), policy("a"), policy("c", "ns"), policy("d")];

    expect(orderByScope(items).map((item) => item.getName())).toEqual(["a", "d", "b", "c"]);
  });
});
