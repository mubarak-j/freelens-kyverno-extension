import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { ClusterPolicyReport } from "../api/clusterpolicyreport/clusterpolicyreport-v1alpha2";
import {
  getCount,
  getPolicyKind,
  getResultState,
  getResultTime,
  type PolicyReportObject,
  type PolicyReportResult,
  summaryKeys,
} from "../api/policy-report";
import { PolicyReport } from "../api/policyreport/policyreport-v1alpha2";
import { PolicyState } from "../components/policy-state";
import styles from "./classic-policy-details.module.scss";
import reportStyles from "./policy-report-details.module.scss";

const { observer } = MobxReact;

const {
  Component: { DrawerItem, DrawerTitle, LinkToObject, Table, TableCell, TableHead, TableRow },
} = Renderer;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// A plain function, not a component: the host's `Table` renders only children whose type is `TableRow` itself.
function renderResult(result: PolicyReportResult, index: number) {
  const time = getResultTime(result);

  return (
    // The results have no key of their own, and their order is the order of the report.
    <TableRow key={index}>
      <TableCell className={reportStyles.result}>
        <PolicyState state={getResultState(result)} />
      </TableCell>
      <TableCell className={reportStyles.policy}>
        <div className={styles.lines}>
          <span>{result.policy}</span>
          <span className={reportStyles.kind}>{getPolicyKind(result) ?? result.source ?? "Unknown kind"}</span>
        </div>
      </TableCell>
      <TableCell className={reportStyles.short}>{result.rule || "N/A"}</TableCell>
      <TableCell className={reportStyles.short}>{result.severity ? capitalize(result.severity) : "N/A"}</TableCell>
      <TableCell className={reportStyles.message}>{result.message || "N/A"}</TableCell>
      <TableCell className={reportStyles.short}>
        {time ? time.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" }) : "N/A"}
      </TableCell>
    </TableRow>
  );
}

/** The counts of the summary of a report, in the order of `summaryKeys`. */
export const formatSummary = (report: PolicyReportObject) =>
  summaryKeys.map((key) => `${capitalize(key)} ${getCount(report, key)}`).join(", ");

/** The results of a report, in its order. */
export function ReportResults({ results }: { results: PolicyReportResult[] }) {
  return (
    // A scrollable table is a flex item of the drawer through `display: contents`, and shrinks to no height.
    <Table className={`${styles.rules} ${reportStyles.results}`} scrollable={false}>
      <TableHead>
        <TableCell className={reportStyles.result}>Result</TableCell>
        <TableCell className={reportStyles.policy}>Policy</TableCell>
        <TableCell className={reportStyles.short}>Rule</TableCell>
        <TableCell className={reportStyles.short}>Severity</TableCell>
        <TableCell className={reportStyles.message}>Message</TableCell>
        <TableCell className={reportStyles.short}>Time</TableCell>
      </TableHead>
      {results.map(renderResult)}
    </Table>
  );
}

function ReportDetails({ object }: { object: PolicyReport | ClusterPolicyReport }) {
  const results = object.results ?? [];

  return (
    <div className={styles.details}>
      <DrawerTitle>Kyverno</DrawerTitle>
      <DrawerItem name="Resource" hidden={!object.scope}>
        <span className={styles.api}>
          {object.scope?.kind}
          <LinkToObject objectRef={object.scope} object={object} />
        </span>
      </DrawerItem>
      <DrawerItem name="API">wgpolicyk8s.io/v1alpha2</DrawerItem>
      <DrawerItem name="Summary">{formatSummary(object)}</DrawerItem>

      {results.length > 0 && (
        <>
          <DrawerTitle>Results</DrawerTitle>
          <ReportResults results={results} />
        </>
      )}
    </div>
  );
}

export const PolicyReportDetails = observer(({ object }: Renderer.Component.KubeObjectDetailsProps<PolicyReport>) => (
  <ReportDetails object={object} />
));

export const ClusterPolicyReportDetails = observer(
  ({ object }: Renderer.Component.KubeObjectDetailsProps<ClusterPolicyReport>) => <ReportDetails object={object} />,
);
