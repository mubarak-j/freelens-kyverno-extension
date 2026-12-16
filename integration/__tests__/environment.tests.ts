/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

// The test environment of SPEC-0003: Freelens opens the test cluster as the
// admin and as the restricted user, whose namespace filter offers its two
// namespaces only. On the definitions tier, a fixture gets its status from the
// session, and the records of the objects see only the session's own writes.

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  applyFixture,
  appReady,
  changedObjects,
  connectApp,
  disconnectKindCluster,
  kindClusterId,
  kindClusterName,
  kubectl,
  offeredNamespaces,
  openKindCluster,
  recordObjects,
  removeFixture,
  restrictedNamespaces,
  setRestrictedNamespaces,
} from "./extension-helpers";

import type { AppSession } from "./extension-helpers";

const fixture = "environment/policy.yaml";

describe.skipIf(!(await appReady({ cluster: true })))("test environment", () => {
  let session: AppSession;

  beforeAll(async () => {
    session = await connectApp();
  }, 120 * 1000);

  afterAll(async () => {
    if (!session) return;

    await disconnectKindCluster(session);
    await disconnectKindCluster(session, { restricted: true });
    expect(await session.close()).toEqual([]);
  }, 120 * 1000);

  it("opens the cluster as the admin", async () => {
    await disconnectKindCluster(session);
    await openKindCluster(session, { selectNamespace: false });
  });

  it("offers the restricted user its two namespaces only", async () => {
    await disconnectKindCluster(session, { restricted: true });
    await setRestrictedNamespaces(session);
    session.allowForbiddenIn(await kindClusterId(session.window, { restricted: true }));

    const frame = await openKindCluster(session, { restricted: true, selectNamespace: false });
    const offered = await offeredNamespaces(frame);

    for (const namespace of restrictedNamespaces) {
      expect(offered).toContain(namespace);
    }
    expect(offered).not.toContain("team-c");
  });

  // Kyverno 1.20 rejects a new classic policy (SPEC-0001, R1.42), so the real
  // tier takes no such fixture.
  it.skipIf(kindClusterName === "kyverno")("writes the status of a fixture, and records only its writes", () => {
    const before = recordObjects("policies.kyverno.io");
    const version = applyFixture(fixture);

    try {
      const reason = kubectl(
        "get",
        "-n",
        "team-c",
        "policies.kyverno.io",
        "environment-check",
        "-o",
        'jsonpath={.status.conditions[?(@.type=="Ready")].reason}',
      );

      expect(reason).toBe("Succeeded");

      const after = recordObjects("policies.kyverno.io");

      expect(changedObjects(before, after, [version])).toEqual([]);
      expect(changedObjects(before, after)).toEqual([`team-c/environment-check: absent -> ${version}`]);
    } finally {
      removeFixture(fixture);
    }
  });
});
