import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { getPolicyRef } from "../api/policy-exception";
import { PolicyException } from "../api/policyexception/policyexception-v2";
import styles from "./classic-policy-details.module.scss";

import type { ResourceFilter } from "../api/types";

const { observer } = MobxReact;

const {
  Component: { Badge, DrawerItem, DrawerTitle, Table, TableCell, TableHead, TableRow },
} = Renderer;

const list = (values: readonly string[] | undefined) => (values?.length ? values.join(", ") : "N/A");

// A function, not a component: the host's `Table` keeps only the `TableRow` elements among its children.
function matchRows(label: string, filters: readonly ResourceFilter[]) {
  return filters.map((filter, index) => (
    // The filters have no key of their own, and their order is the order of the spec.
    <TableRow key={`${label}-${index}`}>
      <TableCell>{label}</TableCell>
      <TableCell>{list(filter.resources?.kinds)}</TableCell>
      <TableCell>{list(filter.resources?.namespaces)}</TableCell>
      <TableCell>{list(filter.resources?.names)}</TableCell>
    </TableRow>
  ));
}

export const PolicyExceptionDetails = observer(
  ({ object }: Renderer.Component.KubeObjectDetailsProps<PolicyException>) => {
    const { exceptions, match, conditions, podSecurity = [] } = object.spec;
    const conditionCount = (conditions?.any?.length ?? 0) + (conditions?.all?.length ?? 0);

    return (
      <div className={styles.details}>
        <DrawerTitle>Kyverno</DrawerTitle>
        <DrawerItem name="API">
          <span className={styles.api}>
            <span>kyverno.io/v2</span>
            <Badge label="Deprecated" small />
          </span>
        </DrawerItem>
        <DrawerItem name="Background">{object.spec.background === false ? "No" : "Yes"}</DrawerItem>
        <DrawerItem name="Conditions" hidden={conditionCount === 0}>
          {conditionCount}
        </DrawerItem>

        <DrawerTitle>Exceptions</DrawerTitle>
        {/* A scrollable table is a flex item of the drawer through `display: contents`, and shrinks to no height. */}
        <Table className={styles.rules} scrollable={false}>
          <TableHead>
            <TableCell>Policy</TableCell>
            <TableCell>Kind</TableCell>
            <TableCell>Rules</TableCell>
          </TableHead>
          {exceptions.map((exception) => {
            const ref = getPolicyRef(exception);

            return (
              <TableRow key={exception.policyName}>
                <TableCell>{exception.policyName}</TableCell>
                <TableCell>{ref.kind}</TableCell>
                <TableCell>{list(exception.ruleNames)}</TableCell>
              </TableRow>
            );
          })}
        </Table>

        <DrawerTitle>Match</DrawerTitle>
        <Table className={styles.rules} scrollable={false}>
          <TableHead>
            <TableCell>Filter</TableCell>
            <TableCell>Kinds</TableCell>
            <TableCell>Namespaces</TableCell>
            <TableCell>Names</TableCell>
          </TableHead>
          {matchRows("Any", match.any ?? [])}
          {matchRows("All", match.all ?? [])}
        </Table>

        {podSecurity.length > 0 && (
          <>
            <DrawerTitle>Pod Security</DrawerTitle>
            <Table className={styles.rules} scrollable={false}>
              <TableHead>
                <TableCell>Control</TableCell>
                <TableCell>Images</TableCell>
                <TableCell>Field</TableCell>
                <TableCell>Values</TableCell>
              </TableHead>
              {podSecurity.map((control, index) => (
                <TableRow key={index}>
                  <TableCell>{control.controlName}</TableCell>
                  <TableCell>{list(control.images)}</TableCell>
                  <TableCell>{control.restrictedField ?? "N/A"}</TableCell>
                  <TableCell>{list(control.values)}</TableCell>
                </TableRow>
              ))}
            </Table>
          </>
        )}
      </div>
    );
  },
);
