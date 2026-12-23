/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { Renderer } from "@freelensapp/extensions";
import { ClusterPolicy } from "./api/clusterpolicy/clusterpolicy-v1";
import { ClusterPolicyReport } from "./api/clusterpolicyreport/clusterpolicyreport-v1alpha2";
import { ImageValidatingPolicy } from "./api/imagevalidatingpolicy/imagevalidatingpolicy-v1";
import { NamespacedImageValidatingPolicy } from "./api/namespacedimagevalidatingpolicy/namespacedimagevalidatingpolicy-v1";
import { Policy } from "./api/policy/policy-v1";
import { PolicyException } from "./api/policyexception/policyexception-v2";
import { PolicyReport } from "./api/policyreport/policyreport-v1alpha2";
import { ClusterPolicyDetails, PolicyDetails } from "./details/classic-policy-details";
import { ImageValidatingPolicyDetails, NamespacedImageValidatingPolicyDetails } from "./details/image-policy-details";
import { PolicyExceptionDetails } from "./details/policy-exception-details";
import { ClusterPolicyReportDetails, PolicyReportDetails } from "./details/policy-report-details";
import { WorkloadPolicyDetails } from "./details/workload-policy-details";
import { KyvernoIcon } from "./icons/kyverno";
import { BlockedRequestsPage } from "./pages/blocked-requests";
import { ClusterPoliciesPage, PoliciesPage } from "./pages/classic-policies";
import { ImageValidatingPoliciesPage } from "./pages/image-policies";
import { OverviewPage } from "./pages/overview";
import { PolicyExceptionsPage } from "./pages/policy-exceptions";
import { PolicyReportsPage } from "./pages/policy-reports";

const { CronJob, DaemonSet, Deployment, Job, Pod, ReplicaSet, StatefulSet } = Renderer.K8sApi;

export default class KyvernoRenderer extends Renderer.LensExtension {
  clusterPages = [
    { id: "kyverno", components: { Page: () => <OverviewPage extension={this} /> } },
    { id: "clusterpolicies", components: { Page: ClusterPoliciesPage } },
    { id: "policies", components: { Page: PoliciesPage } },
    { id: "policyexceptions", components: { Page: PolicyExceptionsPage } },
    { id: "imagevalidatingpolicies", components: { Page: ImageValidatingPoliciesPage } },
    { id: "policyreports", components: { Page: PolicyReportsPage } },
    { id: "blockedrequests", components: { Page: BlockedRequestsPage } },
  ];

  // The root comes first, so the page `kyverno` renders without tabs, and its children render inside the tabs of
  // their siblings.
  clusterPageMenus = [
    { id: "kyverno", title: "Kyverno", target: { pageId: "kyverno" }, components: { Icon: KyvernoIcon } },
    { id: "overview", parentId: "kyverno", title: "Overview", target: { pageId: "kyverno" }, components: {} },
    {
      id: "clusterpolicies",
      parentId: "kyverno",
      title: ClusterPolicy.crd.title,
      target: { pageId: "clusterpolicies" },
      components: {},
    },
    { id: "policies", parentId: "kyverno", title: Policy.crd.title, target: { pageId: "policies" }, components: {} },
    {
      id: "policyexceptions",
      parentId: "kyverno",
      title: PolicyException.crd.title,
      target: { pageId: "policyexceptions" },
      components: {},
    },
    {
      id: "imagevalidatingpolicies",
      parentId: "kyverno",
      title: ImageValidatingPolicy.crd.title,
      target: { pageId: "imagevalidatingpolicies" },
      components: {},
    },
    {
      id: "policyreports",
      parentId: "kyverno",
      title: PolicyReport.crd.title,
      target: { pageId: "policyreports" },
      components: {},
    },
    {
      id: "blockedrequests",
      parentId: "kyverno",
      title: "Blocked Requests",
      target: { pageId: "blockedrequests" },
      components: {},
    },
  ];

  kubeObjectDetailItems = [
    Renderer.K8sApi.detailsFor(ClusterPolicy, { priority: 10, Details: ClusterPolicyDetails }),
    Renderer.K8sApi.detailsFor(Policy, { priority: 10, Details: PolicyDetails }),
    Renderer.K8sApi.detailsFor(PolicyException, { priority: 10, Details: PolicyExceptionDetails }),
    Renderer.K8sApi.detailsFor(ImageValidatingPolicy, { priority: 10, Details: ImageValidatingPolicyDetails }),
    Renderer.K8sApi.detailsFor(NamespacedImageValidatingPolicy, {
      priority: 10,
      Details: NamespacedImageValidatingPolicyDetails,
    }),
    Renderer.K8sApi.detailsFor(PolicyReport, { priority: 10, Details: PolicyReportDetails }),
    Renderer.K8sApi.detailsFor(ClusterPolicyReport, { priority: 10, Details: ClusterPolicyReportDetails }),
    // The Policy section, after the details of the host and before the events of the object.
    ...[Pod, Deployment, StatefulSet, DaemonSet, ReplicaSet, Job, CronJob].map((kind) =>
      Renderer.K8sApi.detailsFor(kind, { priority: 10, Details: WorkloadPolicyDetails }),
    ),
  ];

  customResources = [
    ClusterPolicy,
    Policy,
    PolicyException,
    ImageValidatingPolicy,
    NamespacedImageValidatingPolicy,
    PolicyReport,
    ClusterPolicyReport,
  ];
}
