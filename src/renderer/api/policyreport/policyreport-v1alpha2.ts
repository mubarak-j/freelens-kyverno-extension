import { Renderer } from "@freelensapp/extensions";

import type { PolicyReportResult, PolicyReportSummary } from "../policy-report";

export class PolicyReport extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  void,
  void
> {
  declare kind: "PolicyReport";
  declare apiVersion: "wgpolicyk8s.io/v1alpha2";
  // A report keeps its fields at the top level, with no spec and no status.
  declare scope?: Renderer.K8sApi.ObjectReference;
  declare summary?: PolicyReportSummary;
  declare results?: PolicyReportResult[];

  static readonly kind = "PolicyReport";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/wgpolicyk8s.io/v1alpha2/policyreports";

  static readonly crd = {
    apiVersions: ["wgpolicyk8s.io/v1alpha2"],
    plural: "policyreports",
    singular: "policyreport",
    shortNames: ["polr"],
    title: "Policy Reports",
  };
}

export class PolicyReportApi extends Renderer.K8sApi.KubeApi<PolicyReport> {}
export class PolicyReportStore extends Renderer.K8sApi.KubeObjectStore<PolicyReport, PolicyReportApi> {}
