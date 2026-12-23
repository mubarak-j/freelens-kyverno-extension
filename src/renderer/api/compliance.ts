// The compliance of the overview, from the results of the reports. Pure functions, with no markup.
//
// The rate is pass / (pass + fail + warn). `error`, `skip` and `Unknown` stay out of it and have counts of their own.
// A result of a resource that a controller owns stays out of every number: with autogen on, a Pod, its ReplicaSet and
// its Deployment carry the same results.

import { getPolicyKind, getResultState, type PolicyReportResult, type ResultState } from "./policy-report";

export type ResultCounts = Record<ResultState, number>;

const emptyCounts = (): ResultCounts => ({ Pass: 0, Fail: 0, Warn: 0, Error: 0, Skip: 0, Unknown: 0 });

/** The rate between 0 and 1, or `undefined` with no counted result: never 100 percent for no data. */
export function getComplianceRate(counts: ResultCounts): number | undefined {
  const counted = counts.Pass + counts.Fail + counts.Warn;

  return counted > 0 ? counts.Pass / counted : undefined;
}

/** Warn counts as a failure, because the rule failed. */
export const getFailures = (counts: ResultCounts) => counts.Fail + counts.Warn;

export interface ReportInput {
  /** The namespace of the report, which is the namespace of its resource, or none for a cluster-scoped resource. */
  namespace?: string;
  /** The UID of the resource of the report. */
  resourceId: string;
  results: PolicyReportResult[];
}

export interface PolicyCompliance {
  policy: string;
  kind?: string;
  source?: string;
  counts: ResultCounts;
}

export interface NamespaceCompliance {
  namespace?: string;
  counts: ResultCounts;
  failingResources: number;
}

export interface Compliance {
  counts: ResultCounts;
  /** The resources with at least one `fail` or `warn` result. */
  failingResources: number;
  /** By failures, the most first, then by name. */
  policies: PolicyCompliance[];
  /** By failures, the most first, then by name. */
  namespaces: NamespaceCompliance[];
}

function byFailures<T extends { counts: ResultCounts }>(name: (item: T) => string) {
  return (a: T, b: T) => getFailures(b.counts) - getFailures(a.counts) || name(a).localeCompare(name(b));
}

export function getCompliance(reports: readonly ReportInput[], isOwned: (resourceId: string) => boolean): Compliance {
  const counts = emptyCounts();
  const policies = new Map<string, PolicyCompliance>();
  const namespaces = new Map<string, NamespaceCompliance>();
  let failingResources = 0;

  for (const report of reports) {
    if (isOwned(report.resourceId)) continue;

    const namespaceKey = report.namespace ?? "";
    const namespace = namespaces.get(namespaceKey) ?? {
      namespace: report.namespace,
      counts: emptyCounts(),
      failingResources: 0,
    };
    let fails = false;

    for (const result of report.results) {
      const state = getResultState(result);
      // The source names the engine, so two kinds can have a policy of the same name.
      const policyKey = `${result.source ?? ""}\n${result.policy}`;
      const policy = policies.get(policyKey) ?? {
        policy: result.policy,
        kind: getPolicyKind(result),
        source: result.source,
        counts: emptyCounts(),
      };

      counts[state]++;
      namespace.counts[state]++;
      policy.counts[state]++;
      fails ||= state === "Fail" || state === "Warn";
      policies.set(policyKey, policy);
    }

    if (fails) {
      failingResources++;
      namespace.failingResources++;
    }

    namespaces.set(namespaceKey, namespace);
  }

  return {
    counts,
    failingResources,
    policies: [...policies.values()].sort(byFailures((item) => item.policy)),
    namespaces: [...namespaces.values()].sort(byFailures((item) => item.namespace ?? "")),
  };
}
