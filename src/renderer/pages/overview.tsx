import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { type ReactNode, useEffect, useState } from "react";
import { getBlockedTime, isBlockedRequest, parseBlockedNote } from "../api/blocked-request";
import {
  type Compliance,
  getCompliance,
  getComplianceRate,
  type NamespaceCompliance,
  type PolicyCompliance,
  type ResultCounts,
} from "../api/compliance";
import { type AnyStore, ListPage } from "../components/list-page";
import { PolicyState } from "../components/policy-state";
import { eventKind, getImagePolicyStores, getPolicyActions, resourceOf } from "./blocked-requests";
import styles from "./overview.module.scss";
import { reportKinds } from "./policy-reports";

import type { ClusterPolicyReport } from "../api/clusterpolicyreport/clusterpolicyreport-v1alpha2";
import type { PolicyReport } from "../api/policyreport/policyreport-v1alpha2";

const { observer } = MobxReact;

const {
  Component: {
    Badge,
    LinkToNamespace,
    LinkToObject,
    NamespaceSelectFilter,
    ReactiveDuration,
    Spinner,
    Table,
    TableCell,
    TableHead,
    TableRow,
  },
  K8sApi: { KubeEvent, jobStore, namespaceStore, podsStore, replicaSetStore },
} = Renderer;

type Report = PolicyReport | ClusterPolicyReport;
type KubeEvent = Renderer.K8sApi.KubeEvent;
type Store = Pick<AnyStore, "loadAll" | "subscribe" | "api">;

export const FORMULA =
  "Compliance rate: pass / (pass + fail + warn). Error and skip results are counted apart. " +
  "The results of a resource that a controller owns are left out, because its owner carries the same results.";

const RECENT_BLOCKED = 5;

// The kinds whose objects a controller owns when Kyverno writes autogen results: a Pod of a ReplicaSet, a Job, a
// StatefulSet or a DaemonSet, a ReplicaSet of a Deployment, and a Job of a CronJob.
// shortcut: other kinds count as top-level, and a kind the user cannot list too. Add kinds if reports show the need.
const ownerStores: Store[] = [podsStore, replicaSetStore, jobStore] as unknown as Store[];

/**
 * Loads the stores for the namespaces of the filter and watches them, as a list of the host does for its own store.
 * The effect creates the controller that its cleanup aborts, so each run of `React.StrictMode` has its own.
 */
function useWatchedStores(stores: readonly Store[], namespacesKey: string): boolean {
  const storesKey = stores.map((store) => store.api.apiBase).join("\n");
  const [loaded, setLoaded] = useState(false);

  // `stores` is a new array on each render. The API bases name the stores, and `stores` follows them.
  useEffect(() => {
    const controller = new AbortController();

    setLoaded(false);
    void Promise.allSettled(stores.map((store) => store.loadAll({ reqInit: { signal: controller.signal } }))).then(
      () => {
        if (controller.signal.aborted) return;

        for (const store of stores) store.subscribe({ abortController: controller });
        setLoaded(true);
      },
    );

    return () => controller.abort();
  }, [storesKey, namespacesKey]);

  return loaded;
}

const formatRate = (counts: ResultCounts) => {
  const rate = getComplianceRate(counts);

  return rate === undefined
    ? "No data"
    : rate.toLocaleString(undefined, { style: "percent", maximumFractionDigits: 1 });
};

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.figure} data-testid="overview-figure">
      <span className={styles.value}>{children}</span>
      <span className={styles.label}>{label}</span>
    </div>
  );
}

const countColumns = ["Fail", "Warn", "Error", "Skip"] as const;

// Plain functions, not components: the host's `Table` renders only children whose type is `TableRow` itself.
function renderPolicy(item: PolicyCompliance) {
  return (
    <TableRow key={`${item.source ?? ""}\n${item.policy}`}>
      <TableCell className={styles.name}>
        <span className={styles.lines}>
          <span>{item.policy}</span>
          <span className={styles.dimmed}>{item.kind ?? item.source ?? "Unknown kind"}</span>
        </span>
      </TableCell>
      <TableCell className={styles.count}>{formatRate(item.counts)}</TableCell>
      {countColumns.map((state) => (
        <TableCell key={state} className={styles.count}>
          {item.counts[state]}
        </TableCell>
      ))}
    </TableRow>
  );
}

function renderNamespace(item: NamespaceCompliance) {
  return (
    <TableRow key={item.namespace ?? ""}>
      <TableCell className={styles.name}>
        {item.namespace ? <LinkToNamespace namespace={item.namespace} /> : <Badge label="Cluster" small />}
      </TableCell>
      <TableCell className={styles.count}>{formatRate(item.counts)}</TableCell>
      {countColumns.map((state) => (
        <TableCell key={state} className={styles.count}>
          {item.counts[state]}
        </TableCell>
      ))}
      <TableCell className={styles.count}>{item.failingResources}</TableCell>
    </TableRow>
  );
}

function renderBlocked(event: KubeEvent) {
  const note = parseBlockedNote(event.message);

  return (
    <TableRow key={event.getId()}>
      <TableCell className={styles.count}>
        <PolicyState state={note.state} />
      </TableCell>
      <TableCell className={styles.name}>
        <span className={styles.lines}>
          <span>{resourceOf(event) || "N/A"}</span>
          <span className={styles.dimmed}>{event.related?.namespace ?? "Cluster"}</span>
        </span>
      </TableCell>
      <TableCell className={styles.name}>
        <LinkToObject objectRef={event.involvedObject} object={event} />
      </TableCell>
      <TableCell className={styles.message}>{note.message || "N/A"}</TableCell>
      <TableCell className={styles.count}>
        <ReactiveDuration timestamp={getBlockedTime(event)} />
      </TableCell>
    </TableRow>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h6 className={styles.title}>{title}</h6>
      {children}
    </section>
  );
}

function ComplianceView({ compliance }: { compliance: Compliance }) {
  const { counts } = compliance;

  return (
    <>
      <div className={styles.figures}>
        <Figure label="Compliance rate">{formatRate(counts)}</Figure>
        <Figure label="Pass">{counts.Pass}</Figure>
        <Figure label="Fail">{counts.Fail}</Figure>
        <Figure label="Warn">{counts.Warn}</Figure>
        <Figure label="Error">{counts.Error}</Figure>
        <Figure label="Skip">{counts.Skip}</Figure>
        <Figure label="Resources with failures">{compliance.failingResources}</Figure>
      </div>

      <Section title="Policies, the most failures first">
        {compliance.policies.length > 0 ? (
          <Table className={styles.table} scrollable={false}>
            <TableHead>
              <TableCell className={styles.name}>Policy</TableCell>
              <TableCell className={styles.count}>Rate</TableCell>
              {countColumns.map((state) => (
                <TableCell key={state} className={styles.count}>
                  {state}
                </TableCell>
              ))}
            </TableHead>
            {compliance.policies.map(renderPolicy)}
          </Table>
        ) : (
          <p className={styles.empty}>No report holds a result.</p>
        )}
      </Section>

      <Section title="Namespaces, the most failures first">
        {compliance.namespaces.length > 0 ? (
          <Table className={styles.table} scrollable={false}>
            <TableHead>
              <TableCell className={styles.name}>Namespace</TableCell>
              <TableCell className={styles.count}>Rate</TableCell>
              {countColumns.map((state) => (
                <TableCell key={state} className={styles.count}>
                  {state}
                </TableCell>
              ))}
              <TableCell className={styles.count}>Resources with failures</TableCell>
            </TableHead>
            {compliance.namespaces.map(renderNamespace)}
          </Table>
        ) : (
          <p className={styles.empty}>No report holds a result.</p>
        )}
      </Section>
    </>
  );
}

const isControlled = (object: Renderer.K8sApi.KubeObject) =>
  object.metadata.ownerReferences?.some((owner) => owner.controller) ?? false;

const toReportInput = (report: Report) => ({
  namespace: report.getNs(),
  // Kyverno names the report after the UID of its resource.
  resourceId: report.scope?.uid ?? report.getName(),
  results: report.results ?? [],
});

// An observer: it reads the items of the stores and the namespaces of the filter.
const OverviewContent = observer(({ stores, extension }: { stores: AnyStore[]; extension: Renderer.LensExtension }) => {
  const policyStores = getImagePolicyStores();
  const loaded = useWatchedStores(
    [...stores, ...ownerStores, ...policyStores],
    namespaceStore.contextNamespaces.join("\n"),
  );
  const eventStore = stores.find((store) => store.api.apiBase === KubeEvent.apiBase);
  const reportStores = stores.filter((store) => store !== eventStore);

  if (!loaded) {
    return <Spinner center />;
  }

  const owned = new Set(
    ownerStores.flatMap((store) =>
      (store as unknown as AnyStore).items.filter(isControlled).map((object) => object.getId()),
    ),
  );
  const policyActions = getPolicyActions(policyStores);
  const reports = reportStores.flatMap((store) => (store.contextItems as Report[]).map(toReportInput));
  const blocked = (eventStore?.contextItems as KubeEvent[] | undefined)
    ?.filter((event) => isBlockedRequest(event, policyActions))
    .sort((a, b) => (getBlockedTime(b) ?? "").localeCompare(getBlockedTime(a) ?? ""))
    .slice(0, RECENT_BLOCKED);

  return (
    <div className={styles.overview} data-testid="overview">
      <header className={styles.header}>
        <h5>Overview</h5>
        <NamespaceSelectFilter id="kyverno-overview-namespaces" />
      </header>
      <p className={styles.formula}>{FORMULA}</p>

      {reportStores.length > 0 && <ComplianceView compliance={getCompliance(reports, (id) => owned.has(id))} />}

      {blocked && (
        <Section title="Recent blocked requests">
          {blocked.length > 0 ? (
            <Table className={styles.table} scrollable={false}>
              <TableHead>
                <TableCell className={styles.count}>Result</TableCell>
                <TableCell className={styles.name}>Resource</TableCell>
                <TableCell className={styles.name}>Policy</TableCell>
                <TableCell className={styles.message}>Message</TableCell>
                <TableCell className={styles.count}>Time</TableCell>
              </TableHead>
              {blocked.map(renderBlocked)}
            </Table>
          ) : (
            <p className={styles.empty}>No recent blocked request in the selected namespaces.</p>
          )}
          <button type="button" className={styles.more} onClick={() => void extension.navigate("blockedrequests")}>
            All blocked requests
          </button>
        </Section>
      )}
    </div>
  );
});

// The host wraps a registered page in `observer` itself, and rejects a page that already is one.
export const OverviewPage = ({ extension }: { extension: Renderer.LensExtension }) => (
  <ListPage kinds={[...reportKinds, eventKind]}>
    {(stores: AnyStore[]) => <OverviewContent stores={stores} extension={extension} />}
  </ListPage>
);
