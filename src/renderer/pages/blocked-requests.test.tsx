// @vitest-environment jsdom

import { Renderer } from "@freelensapp/extensions";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BLOCKED_NOTICE, BlockedRequestsPage } from "./blocked-requests";

const context = { contextNamespaces: [] as string[], isLoadingAll: () => context.contextNamespaces.length === 0 };
const store = Renderer.K8sApi.eventStore as unknown as { contextItems: unknown[] };

function serve(items: unknown[], answer: () => Promise<unknown>) {
  store.contextItems = items;
  vi.spyOn(Renderer.K8sApi.KubeObjectStore.prototype, "context", "get").mockReturnValue(context as never);
  vi.spyOn(Renderer.K8sApi.KubeApi.prototype, "list").mockImplementation(answer as never);
}

const event = (action: string, message: string) => ({
  action,
  reportingComponent: "kyverno-admission",
  involvedObject: { kind: "ImageValidatingPolicy", name: "deny-latest", apiVersion: "policies.kyverno.io/v1beta1" },
  related: { kind: "Pod", name: "web", namespace: "team-a" },
  eventTime: "2026-12-23T19:21:15.427753Z",
  message,
  metadata: { creationTimestamp: "2026-12-23T19:21:15Z" },
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the blocked requests page", () => {
  it("lists the blocked requests only, with the rule and the message of the note, under the notice", async () => {
    serve(
      [
        event("Resource Blocked", "Pod team-a/web: [deny-latest] fail (blocked); The tag latest is not allowed."),
        event("Resource Passed", "Pod team-a/other: [deny-latest] fail; audit"),
      ],
      () => Promise.resolve([]),
    );

    render(<BlockedRequestsPage />);

    const row = await screen.findByTestId("row");

    expect(screen.getAllByTestId("row")).toHaveLength(1);
    expect(within(row).getByText("Pod web")).toBeDefined();
    expect(within(row).getByText("Fail")).toBeDefined();
    expect(within(row).getByText("The tag latest is not allowed.")).toBeDefined();
    expect(screen.getByTestId("page-notice").textContent).toBe(BLOCKED_NOTICE);
  });

  it("names the permission in the restricted state", async () => {
    serve([], () => Promise.reject({ kind: "Status", code: 403, message: "denied" }));

    render(<BlockedRequestsPage />);

    expect((await screen.findByTestId("page-message")).textContent).toBe(
      "You cannot list Events. Listing them takes the permission list on events in a namespace.",
    );
  });
});
