import { Renderer } from "@freelensapp/extensions";

import type { PolicyStatus, Spec } from "../types";

export class ClusterPolicy extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  PolicyStatus,
  Spec
> {
  declare kind: "ClusterPolicy";
  declare apiVersion: "kyverno.io/v1";

  static readonly kind = "ClusterPolicy";
  static readonly namespaced = false;
  static readonly apiBase = "/apis/kyverno.io/v1/clusterpolicies";

  static readonly crd = {
    apiVersions: ["kyverno.io/v1"],
    plural: "clusterpolicies",
    singular: "clusterpolicy",
    shortNames: ["cpol"],
    title: "Cluster Policies",
  };
}

export class ClusterPolicyApi extends Renderer.K8sApi.KubeApi<ClusterPolicy> {}
export class ClusterPolicyStore extends Renderer.K8sApi.KubeObjectStore<ClusterPolicy, ClusterPolicyApi> {}
