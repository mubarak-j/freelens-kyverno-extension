import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { useEffect, useState } from "react";
import { ClusterPolicyReport, ClusterPolicyReportApi } from "../api/clusterpolicyreport/clusterpolicyreport-v1alpha2";
import { getCount, summaryKeys } from "../api/policy-report";
import { PolicyReport, PolicyReportApi } from "../api/policyreport/policyreport-v1alpha2";
import { type AnyStore, ListPage, type PageKind } from "../components/list-page";
import styles from "./classic-policies.module.scss";
import { orderByScope, replaceTotal } from "./image-policies";

const { observer } = MobxReact;

const {
  Component: { Badge, KubeObjectAge, KubeObjectListLayout, LinkToNamespace, LinkToObject, WithTooltip },
} = Renderer;

type Report = PolicyReport | ClusterPolicyReport;
type ReportStore = Renderer.K8sApi.KubeObjectStore<Report>;
type AnyApi = Renderer.K8sApi.KubeApi<Renderer.K8sApi.KubeObject>;

// The namespaced kind comes first: its store drives the table, so the header keeps the namespace filter.
export const reportKinds: PageKind[] = [
  {
    model: PolicyReport,
    createProbeApi: () =>
      new PolicyReportApi({ objectConstructor: PolicyReport, autoRegister: false }) as unknown as AnyApi,
  },
  {
    model: ClusterPolicyReport,
    createProbeApi: () =>
      new ClusterPolicyReportApi({ objectConstructor: ClusterPolicyReport, autoRegister: false }) as unknown as AnyApi,
  },
];

// The `openreports.io` kinds, for the notice only: the extension reads no field of them.
class OpenReport extends Renderer.K8sApi.LensExtensionKubeObject {
  static readonly kind = "Report";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/openreports.io/v1alpha1/reports";
}

class OpenClusterReport extends Renderer.K8sApi.LensExtensionKubeObject {
  static readonly kind = "ClusterReport";
  static readonly namespaced = false;
  static readonly apiBase = "/apis/openreports.io/v1alpha1/clusterreports";
}

export const OPENREPORTS_NOTICE =
  "This cluster holds openreports.io reports. If Kyverno writes them, it writes no wgpolicyk8s.io reports, so this page misses those results. Support for openreports.io reports comes in a later release.";

/**
 * Whether the cluster holds an `openreports.io` report that the user can list, from one list request of `limit: 1`
 * per kind. A denied or failed request counts as none.
 */
function useOpenReports(): boolean {
  const [found, setFound] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    void Promise.allSettled(
      [OpenReport, OpenClusterReport].map((objectConstructor) =>
        new Renderer.K8sApi.KubeApi({ objectConstructor, autoRegister: false }).list(
          { reqInit: { signal: controller.signal } },
          { limit: 1 },
        ),
      ),
    ).then((answers) => {
      if (!controller.signal.aborted) {
        setFound(answers.some((answer) => answer.status === "fulfilled" && (answer.value?.length ?? 0) > 0));
      }
    });

    return () => controller.abort();
  }, []);

  return found;
}

const scopeKind = (report: Report) => report.scope?.kind ?? "";
const scopeName = (report: Report) => report.scope?.name ?? "";

// An observer: it reads the items of the stores itself.
const PolicyReportsList = observer(({ stores, isReady }: { stores: ReportStore[]; isReady: boolean }) => {
  // A namespace filter narrows the namespaced reports only.
  const items = orderByScope(stores.flatMap((store) => store.contextItems));

  return (
    <KubeObjectListLayout<Report, Renderer.K8sApi.KubeApi<Report>>
      tableId="policyreportsTable"
      className={styles.list}
      store={stores[0]}
      dependentStores={stores.slice(1)}
      items={items}
      isReady={isReady}
      customizeHeader={(placeholders) => ({ ...placeholders, info: replaceTotal(placeholders.info, items.length) })}
      sortingCallbacks={{
        kind: scopeKind,
        resource: scopeName,
        namespace: (report: Report) => report.getNs() ?? "",
        ...Object.fromEntries(summaryKeys.map((key) => [key, (report: Report) => getCount(report, key)])),
        age: (report: Report) => report.getCreationTimestamp(),
      }}
      searchFilters={[(report: Report) => [...report.getSearchFields(), scopeKind(report), scopeName(report)]]}
      renderHeaderTitle={PolicyReport.crd.title}
      resourceName={PolicyReport.crd.title}
      renderTableHeader={[
        { title: "Kind", sortBy: "kind", className: styles.action },
        { title: "Resource", sortBy: "resource", className: styles.name },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Pass", sortBy: "pass", className: styles.rules },
        { title: "Fail", sortBy: "fail", className: styles.rules },
        { title: "Warn", sortBy: "warn", className: styles.rules },
        { title: "Error", sortBy: "error", className: styles.rules },
        { title: "Skip", sortBy: "skip", className: styles.rules },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(report: Report) => [
        scopeKind(report) || "N/A",
        report.scope ? (
          <LinkToObject key="resource" objectRef={report.scope} object={report} />
        ) : (
          <WithTooltip key="resource">N/A</WithTooltip>
        ),
        report.getNs() ? (
          <LinkToNamespace key="namespace" namespace={report.getNs()} />
        ) : (
          <Badge key="namespace" label="Cluster" small />
        ),
        ...summaryKeys.map((key) => String(getCount(report, key))),
        <KubeObjectAge key="age" object={report} />,
      ]}
    />
  );
});

// The host wraps a registered page in `observer` itself, and rejects a page that already is one.
export const PolicyReportsPage = () => {
  const openReports = useOpenReports();

  return (
    <ListPage kinds={reportKinds} notice={openReports ? <span>{OPENREPORTS_NOTICE}</span> : undefined}>
      {(stores: AnyStore[], isReady) => <PolicyReportsList stores={stores as ReportStore[]} isReady={isReady} />}
    </ListPage>
  );
};
