// The blocked requests: the events that Kyverno records on a policy when it denies a request. Written from the event
// code of Kyverno `v1.19.2` and `v1.20.0`, which agree. Pure functions, with no markup.

import type { Renderer } from "@freelensapp/extensions";

import type { ResultState } from "./policy-report";

type KubeEvent = Renderer.K8sApi.KubeEvent;

/** The sources of the Kyverno events. `kyverno-init` exists at 1.20 only. */
const kyvernoComponents = new Set([
  "kyverno-admission",
  "kyverno-scan",
  "kyverno-generate",
  "kyverno-mutate",
  "kyverno-cleanup",
  "globalcontext-controller",
  "kyverno-init",
]);

/** The validation actions of the policy with this UID, or `undefined` for a policy that the view does not know. */
export type PolicyActions = (uid: string) => readonly string[] | undefined;

const unknownPolicy: PolicyActions = () => undefined;

/**
 * The reason `PolicyViolation` alone does not mark one, because the background scan records it too. If a `Deny` policy
 * matches a request, Kyverno also marks its failing `Audit` policies as blocked, even when it admits the request. So an
 * event whose policy is known and has no `Deny` action is left out. An event of an unknown policy stays.
 */
export const isBlockedRequest = (event: KubeEvent, policyActions: PolicyActions = unknownPolicy) =>
  event.action === "Resource Blocked" &&
  kyvernoComponents.has(event.reportingComponent ?? "") &&
  (policyActions(event.involvedObject.uid)?.includes("Deny") ?? true);

export interface BlockedNote {
  rule?: string;
  state: ResultState;
  message: string;
}

// `<Kind> <namespace>/<name>: [<rule>] <fail|error> (blocked); <message>`. A cluster-scoped resource has no namespace,
// and a `ValidatingPolicy` of 1.19 has no rule. A kind or a name never holds a colon.
const notePattern = /^[^:]*: (?:\[([^\]]*)\] )?(fail|error) \(blocked\)(?:; ([\s\S]*))?$/;

/**
 * The rule, the result and the message of the rule, from the note of a blocked request. The rule exists nowhere else.
 * A note in another form is the message as a whole, with the state `Unknown`.
 */
export function parseBlockedNote(note = ""): BlockedNote {
  const match = notePattern.exec(note);

  if (!match) {
    return { state: "Unknown", message: note };
  }

  const [, rule, result, message = ""] = match;

  return { rule: rule || undefined, state: result === "fail" ? "Fail" : "Error", message };
}

/** Kyverno sets `eventTime`. The older fields stand in for an event of another writer. */
export const getBlockedTime = (event: KubeEvent) =>
  event.eventTime ?? event.lastTimestamp ?? event.firstTimestamp ?? event.metadata.creationTimestamp;
