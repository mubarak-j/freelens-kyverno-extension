// The access probe of a page (SPEC-0002, "Access probe"). The store of the host shows a denied list as an empty one,
// so each page sends a list request of its own and decides from the status code of the answer, never from its text.

import { Renderer } from "@freelensapp/extensions";

export type ProbeResult =
  { access: "allowed" } | { access: "denied" } | { access: "not-installed" } | { access: "failed"; message: string };

function messageOf(error: unknown): string {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
    return error.message;
  }

  return String(error);
}

/**
 * Classifies the settled answer of one probe request. Returns `undefined` when the signal of the probe is aborted:
 * the answer is then ignored, and the page probes again on its next mount.
 */
export function classifyProbe(answer: PromiseSettledResult<unknown>, signal: AbortSignal): ProbeResult | undefined {
  if (signal.aborted) {
    return undefined;
  }

  if (answer.status === "fulfilled") {
    return { access: "allowed" };
  }

  switch (Renderer.K8sApi.getStatusCode(answer.reason)) {
    case 403:
      return { access: "denied" };
    case 404:
      return { access: "not-installed" };
    default:
      return { access: "failed", message: messageOf(answer.reason) };
  }
}

export type PageAccess =
  | { state: "loading" }
  | { state: "allowed"; deniedNamespaces: string[] }
  | { state: "restricted" }
  | { state: "not-installed" }
  | { state: "failed"; message: string };

/**
 * Combines the results of the probed scopes, a namespace or `undefined` for the cluster scope. A kind that is not
 * served wins over everything else, then a failure. Denied everywhere is Restricted, denied in some namespaces only is
 * Partial: allowed, with the denied namespaces named.
 */
export function combineProbes(results: readonly (readonly [string | undefined, ProbeResult])[]): PageAccess {
  if (results.some(([, result]) => result.access === "not-installed")) {
    return { state: "not-installed" };
  }

  for (const [, result] of results) {
    if (result.access === "failed") {
      return { state: "failed", message: result.message };
    }
  }

  const denied = results.filter(([, result]) => result.access === "denied");

  if (denied.length === results.length) {
    return { state: "restricted" };
  }

  return { state: "allowed", deniedNamespaces: denied.flatMap(([namespace]) => namespace ?? []) };
}
