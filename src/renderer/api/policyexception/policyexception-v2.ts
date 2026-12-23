// `PolicyException` of `kyverno.io/v2`. Written from the `openAPIV3Schema` of the CRD of Kyverno `v1.20.0`, with the
// fields that the views read. `v2beta1` has the same schema. The kind has no status.

import { Renderer } from "@freelensapp/extensions";

import type { MatchResources } from "../types";

export interface Exception {
  /** `NAME` of a `ClusterPolicy`, or `NAMESPACE/NAME` of a `Policy`. */
  policyName: string;
  /** Wildcard patterns of rule names. */
  ruleNames: string[];
}

export type PodSecurityControlName =
  | "HostProcess"
  | "Host Namespaces"
  | "Privileged Containers"
  | "Capabilities"
  | "HostPath Volumes"
  | "Host Ports"
  | "AppArmor"
  | "SELinux"
  | "/proc Mount Type"
  | "Seccomp"
  | "Sysctls"
  | "Volume Types"
  | "Privilege Escalation"
  | "Running as Non-root"
  | "Running as Non-root user";

export interface PodSecurityStandard {
  controlName: PodSecurityControlName;
  images?: string[];
  restrictedField?: string;
  values?: string[];
}

export interface AnyAllConditions {
  any?: object[];
  all?: object[];
}

export interface PolicyExceptionSpec {
  background?: boolean;
  conditions?: AnyAllConditions;
  exceptions: Exception[];
  match: MatchResources;
  podSecurity?: PodSecurityStandard[];
}

export class PolicyException extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  unknown,
  PolicyExceptionSpec
> {
  declare kind: "PolicyException";
  declare apiVersion: "kyverno.io/v2";

  static readonly kind = "PolicyException";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/kyverno.io/v2/policyexceptions";

  static readonly crd = {
    apiVersions: ["kyverno.io/v2"],
    plural: "policyexceptions",
    singular: "policyexception",
    shortNames: ["polex"],
    title: "Policy Exceptions",
  };
}

export class PolicyExceptionApi extends Renderer.K8sApi.KubeApi<PolicyException> {}
export class PolicyExceptionStore extends Renderer.K8sApi.KubeObjectStore<PolicyException, PolicyExceptionApi> {}
