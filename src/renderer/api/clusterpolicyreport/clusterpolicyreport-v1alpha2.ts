import { Renderer } from "@freelensapp/extensions";

import type { PolicyReportResult, PolicyReportSummary } from "../policy-report";

export class ClusterPolicyReport extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  void,
  void
> {
  declare kind: "ClusterPolicyReport";
  declare apiVersion: "wgpolicyk8s.io/v1alpha2";
  // A report keeps its fields at the top level, with no spec and no status.
  declare scope?: Renderer.K8sApi.ObjectReference;
  declare summary?: PolicyReportSummary;
  declare results?: PolicyReportResult[];

  static readonly kind = "ClusterPolicyReport";
  static readonly namespaced = false;
  static readonly apiBase = "/apis/wgpolicyk8s.io/v1alpha2/clusterpolicyreports";

  static readonly crd = {
    apiVersions: ["wgpolicyk8s.io/v1alpha2"],
    plural: "clusterpolicyreports",
    singular: "clusterpolicyreport",
    shortNames: ["cpolr"],
    title: "Cluster Policy Reports",
  };
}

export class ClusterPolicyReportApi extends Renderer.K8sApi.KubeApi<ClusterPolicyReport> {}
export class ClusterPolicyReportStore extends Renderer.K8sApi.KubeObjectStore<
  ClusterPolicyReport,
  ClusterPolicyReportApi
> {}
