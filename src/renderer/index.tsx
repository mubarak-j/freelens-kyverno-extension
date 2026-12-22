/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { Renderer } from "@freelensapp/extensions";
import { ClusterPolicy } from "./api/clusterpolicy/clusterpolicy-v1";
import { Policy } from "./api/policy/policy-v1";
import { ClusterPolicyDetails, PolicyDetails } from "./details/classic-policy-details";
import { KyvernoIcon } from "./icons/kyverno";
import { ClusterPoliciesPage, PoliciesPage } from "./pages/classic-policies";

export default class KyvernoRenderer extends Renderer.LensExtension {
  clusterPages = [
    // Until the overview exists, the root page shows the Cluster Policies list (SPEC-0002).
    { id: "kyverno", components: { Page: ClusterPoliciesPage } },
    { id: "clusterpolicies", components: { Page: ClusterPoliciesPage } },
    { id: "policies", components: { Page: PoliciesPage } },
  ];

  // The root comes first, so the page `kyverno` renders without tabs, and its children render inside the tabs of
  // their siblings.
  clusterPageMenus = [
    { id: "kyverno", title: "Kyverno", target: { pageId: "kyverno" }, components: { Icon: KyvernoIcon } },
    {
      id: "clusterpolicies",
      parentId: "kyverno",
      title: ClusterPolicy.crd.title,
      target: { pageId: "clusterpolicies" },
      components: {},
    },
    { id: "policies", parentId: "kyverno", title: Policy.crd.title, target: { pageId: "policies" }, components: {} },
  ];

  kubeObjectDetailItems = [
    Renderer.K8sApi.detailsFor(ClusterPolicy, { priority: 10, Details: ClusterPolicyDetails }),
    Renderer.K8sApi.detailsFor(Policy, { priority: 10, Details: PolicyDetails }),
  ];

  customResources = [ClusterPolicy, Policy];
}
