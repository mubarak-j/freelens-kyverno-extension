import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { type ReactNode, useEffect, useState } from "react";
import { PolicyReport, PolicyReportApi } from "../api/policyreport/policyreport-v1alpha2";
import { classifyResourceReport, type ResourceReport, reportSelector } from "../api/resource-report";
import styles from "./classic-policy-details.module.scss";
import { formatSummary, ReportResults } from "./policy-report-details";

const { observer } = MobxReact;

const {
  Component: { DrawerItem, DrawerTitle, Icon, LinkToObject, Spinner },
} = Renderer;

const loading: ResourceReport = { state: "loading" };

/**
 * Reads the report of the resource once per UID, with a list request of its own: the report store of the host may not
 * be loaded, and it shows a denied list as an empty one.
 */
function useResourceReport(uid: string, namespace: string): ResourceReport {
  const [report, setReport] = useState<ResourceReport>(loading);

  useEffect(() => {
    const controller = new AbortController();
    const api = new PolicyReportApi({ objectConstructor: PolicyReport, autoRegister: false });

    setReport(loading);
    void Promise.allSettled([
      api.list({ namespace, reqInit: { signal: controller.signal } }, { fieldSelector: reportSelector(uid) }),
    ]).then(([answer]) => {
      const result = classifyResourceReport(answer, controller.signal);

      if (result) setReport(result);
    });

    return () => controller.abort();
  }, [uid, namespace]);

  return report;
}

/**
 * The Policy section of the details of a namespaced workload: the results of the report that Kyverno names after its
 * UID. Hidden when the cluster does not serve the report kind.
 */
export const WorkloadPolicyDetails = observer(({ object }: Renderer.Component.KubeObjectDetailsProps) => {
  const namespace = object.getNs() ?? "";
  const report = useResourceReport(object.getId(), namespace);

  if (report.state === "not-installed") {
    return null;
  }

  let content: ReactNode;

  switch (report.state) {
    case "loading":
      content = <Spinner />;
      break;
    case "none":
      content = <DrawerItem name="Results">No Kyverno policy reported a result for this resource.</DrawerItem>;
      break;
    case "denied":
      content = (
        <DrawerItem name="Results">
          <span className={styles.api}>
            <Icon material="lock" small />
            You cannot list Policy Reports in {namespace}. Reading them takes the permission list on
            policyreports.wgpolicyk8s.io in the namespace.
          </span>
        </DrawerItem>
      );
      break;
    case "failed":
      content = <DrawerItem name="Results">The read of the policy report failed: {report.message}</DrawerItem>;
      break;
    case "found":
      content = (
        <>
          <DrawerItem name="Report">
            <LinkToObject
              objectRef={{
                kind: PolicyReport.kind,
                apiVersion: PolicyReport.crd.apiVersions[0],
                name: report.report.getName(),
                namespace,
              }}
              object={object}
            />
          </DrawerItem>
          <DrawerItem name="Summary">{formatSummary(report.report)}</DrawerItem>
          {(report.report.results?.length ?? 0) > 0 && <ReportResults results={report.report.results ?? []} />}
        </>
      );
      break;
  }

  return (
    <div className={styles.details} data-testid="workload-policy">
      <DrawerTitle>Policy</DrawerTitle>
      {content}
    </div>
  );
});
