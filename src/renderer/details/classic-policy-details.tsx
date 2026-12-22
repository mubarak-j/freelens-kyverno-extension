import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import {
  formatOverride,
  getAutogenRuleNames,
  getImageActions,
  getMessage,
  getRuleAction,
  getRuleKinds,
  getRuleType,
  getState,
  isKyverno120,
  normalizeAction,
} from "../api/classic-policy";
import { ClusterPolicy } from "../api/clusterpolicy/clusterpolicy-v1";
import { Policy } from "../api/policy/policy-v1";
import { PolicyState } from "../components/policy-state";
import styles from "./classic-policy-details.module.scss";

import type { Rule } from "../api/types";

const { observer } = MobxReact;

const {
  Component: { Badge, DrawerItem, DrawerTitle, Table, TableCell, TableHead, TableRow },
} = Renderer;

type ClassicPolicy = ClusterPolicy | Policy;

// The 1.20 flag over the loaded items of the store of the kind, and the object itself, which the store may not hold
// when the details open from elsewhere.
function getKyverno120(object: ClassicPolicy, model: typeof ClusterPolicy | typeof Policy): boolean {
  let items: readonly ClassicPolicy[] = [];

  try {
    items = model.getStore<ClassicPolicy>().items;
  } catch {
    // No store: the flag comes from the object alone.
  }

  return isKyverno120([object, ...items]);
}

function RuleAction({ policy, rule }: { policy: ClassicPolicy; rule: Rule }) {
  if (rule.verifyImages) {
    return <>{getImageActions(rule).join(", ") || "N/A"}</>;
  }

  const overrides = rule.validate?.failureActionOverrides ?? [];

  return (
    <div className={styles.lines}>
      <span>{getRuleAction(policy, rule)}</span>
      {overrides.map((override, index) => (
        // The overrides have no key of their own, and their order is the order of the spec.
        <span key={index}>{formatOverride(override)}</span>
      ))}
    </div>
  );
}

function ClassicPolicyDetails({
  object,
  model,
}: {
  object: ClassicPolicy;
  model: typeof ClusterPolicy | typeof Policy;
}) {
  const kyverno120 = getKyverno120(object, model);
  const message = getMessage(object);
  const overrides = object.spec.validationFailureActionOverrides ?? [];
  const rules = object.spec.rules ?? [];
  const autogenRules = getAutogenRuleNames(object);

  return (
    <div className={styles.details}>
      <DrawerTitle>Kyverno</DrawerTitle>
      <DrawerItem name="State">
        <PolicyState state={getState(object, kyverno120)} />
      </DrawerItem>
      <DrawerItem name="Message" hidden={!message}>
        {message}
      </DrawerItem>
      <DrawerItem name="API">
        <span className={styles.api}>
          <span>kyverno.io/v1</span>
          <Badge label="Deprecated" small />
        </span>
      </DrawerItem>
      <DrawerItem name="Action">{normalizeAction(object.spec.validationFailureAction)}</DrawerItem>
      <DrawerItem name="Overrides" hidden={overrides.length === 0}>
        <div className={styles.lines}>
          {overrides.map((override, index) => (
            <span key={index}>{formatOverride(override)}</span>
          ))}
        </div>
      </DrawerItem>
      <DrawerItem name="Background">{object.spec.background === false ? "No" : "Yes"}</DrawerItem>
      <DrawerItem name="Admission">{object.spec.admission === false ? "No" : "Yes"}</DrawerItem>

      {rules.length > 0 && (
        <>
          <DrawerTitle>Rules</DrawerTitle>
          {/* A scrollable table is a flex item of the drawer through `display: contents`, and shrinks to no height. */}
          <Table className={styles.rules} scrollable={false}>
            <TableHead>
              <TableCell>Name</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Action</TableCell>
              <TableCell>Kinds</TableCell>
            </TableHead>
            {rules.map((rule) => (
              <TableRow key={rule.name}>
                <TableCell>{rule.name}</TableCell>
                <TableCell>{getRuleType(rule)}</TableCell>
                <TableCell>
                  <RuleAction policy={object} rule={rule} />
                </TableCell>
                <TableCell>{getRuleKinds(rule)}</TableCell>
              </TableRow>
            ))}
          </Table>
        </>
      )}

      {autogenRules.length > 0 && (
        <div data-testid="generated-rules">
          <DrawerTitle>Generated rules</DrawerTitle>
          {kyverno120 && (
            <DrawerItem name="Note">Kyverno 1.19 wrote these rules. Kyverno 1.20 no longer updates them.</DrawerItem>
          )}
          <DrawerItem name="Names">
            <div className={styles.lines}>
              {autogenRules.map((name) => (
                <span key={name}>{name}</span>
              ))}
            </div>
          </DrawerItem>
        </div>
      )}
    </div>
  );
}

export const ClusterPolicyDetails = observer(({ object }: Renderer.Component.KubeObjectDetailsProps<ClusterPolicy>) => (
  <ClassicPolicyDetails object={object} model={ClusterPolicy} />
));

export const PolicyDetails = observer(({ object }: Renderer.Component.KubeObjectDetailsProps<Policy>) => (
  <ClassicPolicyDetails object={object} model={Policy} />
));
