import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import {
  type ClassicPolicyObject,
  getActionSummary,
  getMessage,
  getState,
  hasOverrides,
  isKyverno120,
} from "../api/classic-policy";
import { ClusterPolicy, ClusterPolicyApi } from "../api/clusterpolicy/clusterpolicy-v1";
import { Policy, PolicyApi } from "../api/policy/policy-v1";
import { ListPage } from "../components/list-page";
import { PolicyState } from "../components/policy-state";
import styles from "./classic-policies.module.scss";

import type { PageAccess } from "../api/access";

const { observer } = MobxReact;

const {
  Component: { Badge, KubeObjectAge, KubeObjectListLayout, LinkToNamespace, WithTooltip },
} = Renderer;

export const NOTICE = "Kyverno 1.20 and later do not enforce classic policies, and reject new or changed ones.";

type ClassicPolicy = ClusterPolicy | Policy;
type ClassicPolicyModel = typeof ClusterPolicy | typeof Policy;
type ClassicPolicyStore = Renderer.K8sApi.KubeObjectStore<ClassicPolicy>;

function createProbeApi(model: ClassicPolicyModel) {
  return model === ClusterPolicy
    ? new ClusterPolicyApi({ objectConstructor: ClusterPolicy, autoRegister: false })
    : new PolicyApi({ objectConstructor: Policy, autoRegister: false });
}

/**
 * The State cell renders on its own: the host renders a row again only when its object changes, and the state of
 * every policy also depends on the 1.20 flag, which the other policies of the store set.
 */
const StateCell = observer(({ object, store }: { object: ClassicPolicy; store: ClassicPolicyStore }) => (
  <PolicyState state={getState(object, isKyverno120(store.items))} />
));

const yesNo = (value: boolean | undefined) => (value === false ? "No" : "Yes");

function formatAction(policy: ClassicPolicyObject): string {
  const summary = getActionSummary(policy);

  return hasOverrides(policy) ? `${summary} with overrides` : summary;
}

function ClassicPoliciesList({
  model,
  store,
  access,
}: {
  model: ClassicPolicyModel;
  store: ClassicPolicyStore;
  access: PageAccess;
}) {
  const kyverno120 = isKyverno120(store.items);
  const sortingCallbacks = {
    name: (object: ClassicPolicy) => object.getName(),
    namespace: (object: ClassicPolicy) => object.getNs() ?? "",
    action: (object: ClassicPolicy) => formatAction(object),
    background: (object: ClassicPolicy) => yesNo(object.spec.background),
    admission: (object: ClassicPolicy) => yesNo(object.spec.admission),
    rules: (object: ClassicPolicy) => object.spec.rules?.length ?? 0,
    state: (object: ClassicPolicy) => getState(object, kyverno120),
    message: (object: ClassicPolicy) => getMessage(object) ?? "",
    age: (object: ClassicPolicy) => object.getCreationTimestamp(),
  };

  return (
    <KubeObjectListLayout<ClassicPolicy, Renderer.K8sApi.KubeApi<ClassicPolicy>>
      tableId={`${model.crd.plural}Table`}
      className={styles.list}
      store={store}
      isReady={access.state !== "loading"}
      sortingCallbacks={sortingCallbacks}
      searchFilters={[(object: ClassicPolicy) => object.getSearchFields()]}
      renderHeaderTitle={model.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        model.namespaced ? { title: "Namespace", sortBy: "namespace", className: styles.namespace } : undefined,
        { title: "Action", sortBy: "action", className: styles.action },
        { title: "Background", sortBy: "background", className: styles.flag },
        { title: "Admission", sortBy: "admission", className: styles.flag },
        { title: "Rules", sortBy: "rules", className: styles.rules },
        { title: "State", sortBy: "state", className: styles.state },
        { title: "Message", sortBy: "message", className: styles.messageCell },
        { title: "Age", sortBy: "age", className: styles.age },
        // The host gives a cell the header entry of the same index, so both lists leave out the same column.
      ].filter((header) => header !== undefined)}
      renderTableContents={(object: ClassicPolicy) => {
        const message = getMessage(object) ?? "N/A";

        return [
          <WithTooltip key="name">{object.getName()}</WithTooltip>,
          model.namespaced ? <LinkToNamespace key="namespace" namespace={object.getNs()} /> : undefined,
          <WithTooltip key="action">{formatAction(object)}</WithTooltip>,
          yesNo(object.spec.background),
          yesNo(object.spec.admission),
          String(object.spec.rules?.length ?? 0),
          <StateCell key="state" object={object} store={store} />,
          <WithTooltip key="message" data-testid="policy-message">
            {message}
          </WithTooltip>,
          <KubeObjectAge key="age" object={object} />,
        ].filter((cell) => cell !== undefined);
      }}
    />
  );
}

const ClassicPoliciesPage = ({ model }: { model: ClassicPolicyModel }) => (
  <ListPage
    model={model}
    createProbeApi={() => createProbeApi(model) as Renderer.K8sApi.KubeApi<Renderer.K8sApi.KubeObject>}
    notice={
      <>
        <Badge label="Deprecated" small />
        <span>kyverno.io/v1 is deprecated.</span>
        <span>{NOTICE}</span>
      </>
    }
  >
    {(store, access) => <ClassicPoliciesList model={model} store={store as ClassicPolicyStore} access={access} />}
  </ListPage>
);

export const ClusterPoliciesPage = () => <ClassicPoliciesPage model={ClusterPolicy} />;
export const PoliciesPage = () => <ClassicPoliciesPage model={Policy} />;
