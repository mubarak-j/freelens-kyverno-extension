import { Renderer } from "@freelensapp/extensions";

import type { ImagePolicySpec, ImagePolicyStatus } from "../image-policy";

export class NamespacedImageValidatingPolicy extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  ImagePolicyStatus,
  ImagePolicySpec
> {
  declare kind: "NamespacedImageValidatingPolicy";
  declare apiVersion: "policies.kyverno.io/v1";

  static readonly kind = "NamespacedImageValidatingPolicy";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/policies.kyverno.io/v1/namespacedimagevalidatingpolicies";

  static readonly crd = {
    apiVersions: ["policies.kyverno.io/v1"],
    plural: "namespacedimagevalidatingpolicies",
    singular: "namespacedimagevalidatingpolicy",
    shortNames: ["nivpol"],
    title: "Namespaced Image Validating Policies",
  };
}

export class NamespacedImageValidatingPolicyApi extends Renderer.K8sApi.KubeApi<NamespacedImageValidatingPolicy> {}
export class NamespacedImageValidatingPolicyStore extends Renderer.K8sApi.KubeObjectStore<
  NamespacedImageValidatingPolicy,
  NamespacedImageValidatingPolicyApi
> {}
