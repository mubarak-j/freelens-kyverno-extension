// @vitest-environment jsdom

import { Renderer } from "@freelensapp/extensions";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PolicyException } from "../api/policyexception/policyexception-v2";
import { PolicyExceptionDetails } from "../details/policy-exception-details";
import { EXCEPTIONS_NOTICE, PolicyExceptionsPage } from "./policy-exceptions";

const context = { contextNamespaces: [] as string[], isLoadingAll: () => context.contextNamespaces.length === 0 };

function serve(items: unknown[], answer: () => Promise<unknown>) {
  vi.spyOn(PolicyException, "getStore").mockReturnValue({ items } as never);
  vi.spyOn(Renderer.K8sApi.KubeObjectStore.prototype, "context", "get").mockReturnValue(context as never);
  vi.spyOn(Renderer.K8sApi.KubeApi.prototype, "list").mockImplementation(answer as never);
}

const exception = new PolicyException({
  apiVersion: "kyverno.io/v2",
  kind: "PolicyException",
  metadata: {
    name: "allow-debug",
    namespace: "team-a",
    selfLink: "/apis/kyverno.io/v2/namespaces/team-a/policyexceptions/allow-debug",
  },
  spec: {
    exceptions: [
      { policyName: "team-a/no-latest", ruleNames: ["check-*"] },
      { policyName: "require-team", ruleNames: ["check-team"] },
    ],
    match: { any: [{ resources: { kinds: ["Pod"], names: ["debug-*"] } }] },
  },
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the policy exceptions page", () => {
  it("lists an exception with its policies and kinds, under the notice", async () => {
    serve([exception], () => Promise.resolve([]));

    render(<PolicyExceptionsPage />);

    const row = await screen.findByTestId("row");

    expect(within(row).getByText("team-a/no-latest, require-team")).toBeDefined();
    expect(within(row).getByText("Pod")).toBeDefined();
    expect(screen.getByTestId("page-notice").textContent).toContain(EXCEPTIONS_NOTICE);
  });

  it("names the permission in the restricted state", async () => {
    serve([], () => Promise.reject({ kind: "Status", code: 403, message: "denied" }));

    render(<PolicyExceptionsPage />);

    expect((await screen.findByTestId("page-message")).textContent).toBe(
      "You cannot list Policy Exceptions. Listing them takes the permission list on policyexceptions.kyverno.io in a namespace.",
    );
  });

  it("names the group and version in the not installed state", async () => {
    serve([], () => Promise.reject({ kind: "Status", code: 404, message: "not found" }));

    render(<PolicyExceptionsPage />);

    expect((await screen.findByTestId("page-message")).textContent).toContain(
      "it does not serve policyexceptions.kyverno.io/v2.",
    );
  });
});

describe("PolicyExceptionDetails", () => {
  it("shows the kind of each excepted policy and hides empty sections", () => {
    render(<PolicyExceptionDetails object={exception} />);

    expect(screen.getAllByText("Policy")).toHaveLength(2); // the header and the kind of `team-a/no-latest`
    expect(screen.getAllByText("ClusterPolicy")).toHaveLength(1);
    expect(screen.getByText("debug-*")).toBeDefined();
    expect(screen.queryByText("Pod Security")).toBeNull();
    expect(screen.queryByText("Conditions")).toBeNull();
  });
});
