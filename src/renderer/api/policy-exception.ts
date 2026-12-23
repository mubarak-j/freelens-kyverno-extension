// The per-object logic of the `kyverno.io` `PolicyException`. Pure functions, with no markup.

import type { Exception } from "./policyexception/policyexception-v2";

export interface PolicyRef {
  kind: "ClusterPolicy" | "Policy";
  namespace?: string;
  name: string;
}

/** `policyName` is `NAMESPACE/NAME` for a `Policy`, and `NAME` for a `ClusterPolicy`. */
export function getPolicyRef(exception: Exception): PolicyRef {
  const [namespace, name] = exception.policyName.split("/", 2);

  return name === undefined
    ? { kind: "ClusterPolicy", name: exception.policyName }
    : { kind: "Policy", namespace, name };
}

/** The policy names of the exceptions, for one cell of the list. */
export function formatPolicies(exceptions: readonly Exception[]): string {
  return [...new Set(exceptions.map((exception) => exception.policyName))].join(", ");
}
