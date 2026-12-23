/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

// The classic policy views with the real project, on the kind cluster
// "kyverno". For each classic policy of examples/environment, the State and
// Message cells match the Ready condition that kubectl reads. In CI the
// cluster runs Kyverno 1.20.0. With `pnpm e2e:cluster:up --no-upgrade` it
// stays on 1.19.2, and the same session checks that release.

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  appReady,
  connectApp,
  disconnectKindCluster,
  installExtension,
  kindClusterName,
  kubectl,
  openExtensionPage,
  openKindCluster,
  selectAllNamespaces,
} from "./extension-helpers";

import type { AppSession } from "./extension-helpers";

const viewTimeout = { timeout: 60 * 1000 };

interface ReadyColumns {
  name: string;
  ready?: string;
  reason?: string;
  message?: string;
}

/** The name, and the status, reason and message of the Ready condition, of every object of the resource. */
function readPolicies(resource: string): ReadyColumns[] {
  const list = JSON.parse(kubectl("get", resource, "-A", "-o", "json")) as {
    items: {
      metadata: { name: string };
      status?: { conditions?: { type: string; status: string; reason?: string; message?: string }[] };
    }[];
  };

  return list.items.map(({ metadata, status }) => {
    const ready = status?.conditions?.find((condition) => condition.type === "Ready");

    return { name: metadata.name, ready: ready?.status, reason: ready?.reason, message: ready?.message };
  });
}

describe.skipIf(kindClusterName !== "kyverno" || !(await appReady({ cluster: true })))(
  "classic policies of the real project",
  () => {
    let session: AppSession;

    beforeAll(async () => {
      session = await connectApp();
      // Vitest runs the files in the order of their names, so this one can run before extensions.tests.ts.
      await installExtension(session);
    }, 120 * 1000);

    afterAll(async () => {
      if (!session) return;

      await disconnectKindCluster(session);
      expect(await session.close()).toEqual([]);
    }, 120 * 1000);

    it("shows the state and the message of every classic policy as kubectl reads them", async () => {
      const pages = {
        clusterpolicies: readPolicies("clusterpolicies.kyverno.io"),
        policies: readPolicies("policies.kyverno.io"),
      };
      const all = [...pages.clusterpolicies, ...pages.policies];
      const kyverno120 = all.some((policy) => policy.ready === "False" && policy.reason === "Unsupported");
      const expectedState = ({ ready }: ReadyColumns) => {
        if (kyverno120) return "Not enforced";
        if (ready === "True") return "Ready";
        if (ready === "False") return "Not ready";

        return "Unknown";
      };

      expect(all.length).toBeGreaterThan(0);

      await disconnectKindCluster(session);

      const frame = await openKindCluster(session, { selectNamespace: false });

      await selectAllNamespaces(frame);

      for (const [pageId, items] of Object.entries(pages)) {
        await openExtensionPage(frame, pageId);

        for (const policy of items) {
          const cells = frame.locator(".TableRow").filter({ has: frame.getByText(policy.name, { exact: true }) });

          await cells.waitFor(viewTimeout);
          await expect
            .poll(() => cells.getByTestId("policy-state").textContent(), viewTimeout)
            .toBe(expectedState(policy));
          expect(await cells.getByTestId("policy-message").textContent()).toBe(policy.message || "N/A");
        }
      }
    });
  },
);
