import { Renderer } from "@freelensapp/extensions";

import type { PolicyStatus, Spec } from "../types";

export class Policy extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  PolicyStatus,
  Spec
> {
  declare kind: "Policy";
  declare apiVersion: "kyverno.io/v1";

  static readonly kind = "Policy";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/kyverno.io/v1/policies";

  static readonly crd = {
    apiVersions: ["kyverno.io/v1"],
    plural: "policies",
    singular: "policy",
    shortNames: ["pol"],
    title: "Policies",
  };
}

export class PolicyApi extends Renderer.K8sApi.KubeApi<Policy> {}
export class PolicyStore extends Renderer.K8sApi.KubeObjectStore<Policy, PolicyApi> {}
