import { Renderer } from "@freelensapp/extensions";

import type { ImagePolicySpec, ImagePolicyStatus } from "../image-policy";

export class ImageValidatingPolicy extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  ImagePolicyStatus,
  ImagePolicySpec
> {
  declare kind: "ImageValidatingPolicy";
  declare apiVersion: "policies.kyverno.io/v1";

  static readonly kind = "ImageValidatingPolicy";
  static readonly namespaced = false;
  static readonly apiBase = "/apis/policies.kyverno.io/v1/imagevalidatingpolicies";

  static readonly crd = {
    apiVersions: ["policies.kyverno.io/v1"],
    plural: "imagevalidatingpolicies",
    singular: "imagevalidatingpolicy",
    shortNames: ["ivpol"],
    title: "Image Validating Policies",
  };
}

export class ImageValidatingPolicyApi extends Renderer.K8sApi.KubeApi<ImageValidatingPolicy> {}
export class ImageValidatingPolicyStore extends Renderer.K8sApi.KubeObjectStore<
  ImageValidatingPolicy,
  ImageValidatingPolicyApi
> {}
