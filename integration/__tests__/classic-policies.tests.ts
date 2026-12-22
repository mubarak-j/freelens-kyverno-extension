/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

// The views of SPEC-0002 on the definitions tier, in two phases. In phase 1.19
// the fixtures carry the status that Kyverno 1.19 writes. In phase 1.20 the
// session marks them `Unsupported`, as Kyverno 1.20 does, except one that
// keeps `Ready=True`, as a failed patch leaves it (SPEC-0001, R2.25). The
// session records every object of both kinds before and after it drives the
// views, and only its own writes may differ.

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  applyFixture,
  appReady,
  changedObjects,
  closeDetails,
  connectApp,
  disconnectKindCluster,
  installExtension,
  kindClusterId,
  kindClusterName,
  kubectl,
  openExtensionPage,
  openKindCluster,
  recordObjects,
  removeFixture,
  selectAllNamespaces,
  setRestrictedNamespaces,
} from "./extension-helpers";

import type { Frame } from "playwright";

import type { AppSession } from "./extension-helpers";

const viewTimeout = { timeout: 60 * 1000 };

const clusterPolicies = ["classic-ready", "classic-failed", "classic-no-status"];
const policies: Record<string, string> = {
  "classic-team-a": "team-a",
  "classic-team-b": "team-b",
  "classic-team-c": "team-c",
};
const fixtures = [...clusterPolicies, ...Object.keys(policies)].map((name) => `classic-policies/${name}.yaml`);
const resources = ["clusterpolicies.kyverno.io", "policies.kyverno.io"];

const row = (frame: Frame, name: string) =>
  frame.locator(".TableRow").filter({ has: frame.getByText(name, { exact: true }) });

/** Waits until the State and Message cells of the policy show the expected values. */
async function expectCells(frame: Frame, name: string, state: string, message?: string) {
  const cells = row(frame, name);

  await cells.waitFor(viewTimeout);
  await expect.poll(() => cells.getByTestId("policy-state").textContent(), viewTimeout).toBe(state);

  if (message !== undefined) {
    expect(await cells.getByTestId("policy-message").textContent()).toBe(message);
  }
}

/** Marks a policy as Kyverno 1.20 does, through the `status` subresource; returns the version of the write. */
function markUnsupported(name: string, namespace?: string): string {
  const patch = {
    status: {
      conditions: [
        {
          type: "Ready",
          status: "False",
          reason: "Unsupported",
          message: "the policy is not enforced",
          lastTransitionTime: "2026-12-02T00:00:00Z",
        },
      ],
    },
  };
  const target = namespace ? ["policies.kyverno.io", name, "-n", namespace] : ["clusterpolicies.kyverno.io", name];

  return kubectl(
    "patch",
    ...target,
    "--subresource=status",
    "--type=merge",
    "-p",
    JSON.stringify(patch),
    "-o",
    "jsonpath={.metadata.resourceVersion}",
  ).trim();
}

describe.skipIf(kindClusterName !== "kyverno-definitions" || !(await appReady({ cluster: true })))(
  "classic policies on the definitions tier",
  () => {
    let session: AppSession;
    let before: Map<string, string>[];
    const ownVersions: string[] = [];

    beforeAll(async () => {
      session = await connectApp();
      // Vitest runs the files in the order of their names, so this one can run before extensions.tests.ts.
      await installExtension(session);
      before = resources.map(recordObjects);

      for (const fixture of fixtures) {
        ownVersions.push(applyFixture(fixture));
      }
    }, 120 * 1000);

    afterAll(async () => {
      for (const fixture of fixtures) {
        removeFixture(fixture);
      }

      if (!session) return;

      await disconnectKindCluster(session);
      await disconnectKindCluster(session, { restricted: true });
      expect(await session.close()).toEqual([]);
    }, 120 * 1000);

    async function openAsAdmin(pageId: string): Promise<Frame> {
      const frame = await openKindCluster(session, { selectNamespace: false });

      await selectAllNamespaces(frame);
      await openExtensionPage(frame, pageId);

      return frame;
    }

    it("phase 1.19: shows the state and the message of each cluster policy", async () => {
      await disconnectKindCluster(session);

      const frame = await openAsAdmin("clusterpolicies");

      await expectCells(frame, "classic-ready", "Ready", "Ready");
      await expectCells(frame, "classic-failed", "Not ready", "the webhook of the policy is not configured");
      await expectCells(frame, "classic-no-status", "Unknown", "N/A");
    });

    it("phase 1.19: shows the policies of every namespace", async () => {
      const frame = await openAsAdmin("policies");

      await expectCells(frame, "classic-team-a", "Ready", "Ready");
      await expectCells(frame, "classic-team-b", "Not ready", "the policy is not ready yet");
      await expectCells(frame, "classic-team-c", "Ready", "Ready");
    });

    it("holds the parts of the State cell apart", async () => {
      const frame = await openAsAdmin("clusterpolicies");
      const state = row(frame, "classic-ready").getByTestId("policy-state");

      await state.waitFor(viewTimeout);

      const mark = await state.locator(":scope > span").first().boundingBox();
      const word = await state.locator(":scope > span").last().boundingBox();

      expect(mark?.width).toBeGreaterThan(0);
      expect(word && mark && word.x - (mark.x + mark.width)).toBeGreaterThan(0);
    });

    it("shows every header title whole", async () => {
      // The width of the window of CI under xvfb, whatever the window of the machine.
      const cdp = await session.window.context().newCDPSession(session.window);

      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: 1280,
        height: 900,
        deviceScaleFactor: 1,
        mobile: false,
      });

      for (const [pageId, name] of [
        ["clusterpolicies", "classic-ready"],
        ["policies", "classic-team-a"],
      ] as const) {
        const frame = await openAsAdmin(pageId);

        await row(frame, name).waitFor(viewTimeout);

        // A title that does not fit is cut, and its cell scrolls by the part that is hidden.
        const cut = await frame
          .locator(".TableHead .TableCell")
          .evaluateAll((cells) =>
            cells
              .filter((cell) => cell.textContent?.trim() && cell.scrollWidth > cell.clientWidth)
              .map((cell) => cell.textContent?.trim()),
          );

        expect(cut, pageId).toEqual([]);
      }

      await cdp.send("Emulation.clearDeviceMetricsOverride");
      await cdp.detach();
    });

    it("shows the rules table, and the generated rules only where the status has them", async () => {
      const frame = await openAsAdmin("clusterpolicies");
      const details = frame.locator(".KubeObjectDetails");

      for (const [name, generated] of [
        ["classic-ready", 1],
        ["classic-failed", 0],
      ] as const) {
        await closeDetails(frame);
        await row(frame, name).getByText(name, { exact: true }).click();
        await details.getByText("require-team-label", { exact: true }).first().waitFor(viewTimeout);

        // A table in the drawer can collapse to no height while its rows stay in the DOM.
        const rules = details.locator(".Table").filter({ has: frame.getByText("require-team-label", { exact: true }) });

        expect((await rules.boundingBox())?.height).toBeGreaterThan(0);

        expect(await details.getByText("Validate", { exact: true }).count()).toBeGreaterThan(0);
        expect(await details.getByTestId("generated-rules").count()).toBe(generated);
        expect(await details.locator(".ErrorBoundary").count()).toBe(0);
      }

      expect(await details.getByTestId("generated-rules").count()).toBe(0);
      await closeDetails(frame);
    });

    it("shows the restricted user the Restricted state, and the policies of its two namespaces", async () => {
      await disconnectKindCluster(session, { restricted: true });
      await setRestrictedNamespaces(session);
      session.allowForbiddenIn(await kindClusterId(session.window, { restricted: true }));

      const frame = await openKindCluster(session, { restricted: true, selectNamespace: false });

      await selectAllNamespaces(frame);
      await openExtensionPage(frame, "clusterpolicies");

      const message = frame.getByTestId("classic-policies-message");

      await message.waitFor(viewTimeout);
      expect(await message.textContent()).toContain("You cannot list Cluster Policies.");

      await openExtensionPage(frame, "policies");
      await expectCells(frame, "classic-team-a", "Ready");
      await expectCells(frame, "classic-team-b", "Not ready");
      expect(await row(frame, "classic-team-c").count()).toBe(0);
      expect(await frame.getByTestId("classic-policies-partial").count()).toBe(0);

      await disconnectKindCluster(session, { restricted: true });
    });

    it("phase 1.20: shows every policy as Not enforced", async () => {
      // classic-ready keeps Ready=True, as a failed patch of kyverno-init leaves it.
      for (const name of clusterPolicies.filter((name) => name !== "classic-ready")) {
        ownVersions.push(markUnsupported(name));
      }
      for (const [name, namespace] of Object.entries(policies)) {
        ownVersions.push(markUnsupported(name, namespace));
      }

      let frame = await openAsAdmin("clusterpolicies");

      for (const name of clusterPolicies) {
        await expectCells(frame, name, "Not enforced");
      }

      frame = await openAsAdmin("policies");

      for (const name of Object.keys(policies)) {
        await expectCells(frame, name, "Not enforced", "the policy is not enforced");
      }
    });

    it("changes no object apart from its own writes", () => {
      const after = resources.map(recordObjects);

      for (const [index] of resources.entries()) {
        expect(changedObjects(before[index], after[index], ownVersions)).toEqual([]);
      }
    });
  },
);
