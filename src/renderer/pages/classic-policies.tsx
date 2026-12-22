import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { type ReactNode, useEffect, useState } from "react";
import { classifyProbe, combineProbes, type PageAccess, type ProbeResult } from "../api/access";
import {
  type ClassicPolicyObject,
  getActionSummary,
  getMessage,
  getState,
  hasOverrides,
  isKyverno120,
} from "../api/classic-policy";
import { ClusterPolicy, ClusterPolicyApi } from "../api/clusterpolicy/clusterpolicy-v1";
import { Policy, PolicyApi, PolicyStore } from "../api/policy/policy-v1";
import { PolicyState } from "../components/policy-state";
import styles from "./classic-policies.module.scss";

const { observer } = MobxReact;

const {
  Component: { Badge, Icon, KubeObjectAge, KubeObjectListLayout, LinkToNamespace, Spinner, WithTooltip },
} = Renderer;

export const NOTICE = "Kyverno 1.20 and later do not enforce classic policies, and reject new or changed ones.";

type ClassicPolicy = ClusterPolicy | Policy;
type ClassicPolicyModel = typeof ClusterPolicy | typeof Policy;
type ClassicPolicyStore = Renderer.K8sApi.KubeObjectStore<ClassicPolicy>;

// The one place where the extension creates a `KubeApi`: with `autoRegister: false` the host does not register it,
// so it does not replace the API the host builds for the kind, and it works before the host registers that API.
function createProbeApi(model: ClassicPolicyModel) {
  return model === ClusterPolicy
    ? new ClusterPolicyApi({ objectConstructor: ClusterPolicy, autoRegister: false })
    : new PolicyApi({ objectConstructor: Policy, autoRegister: false });
}

/**
 * Probes the access to the kind with one list request of `limit: 1` per namespace, or one at the cluster scope for
 * an empty list. It probes again when the namespaces change. The controller is created inside the effect, so the
 * second run of `React.StrictMode` has its own.
 */
function useAccessProbe(model: ClassicPolicyModel, namespaces: readonly string[]): PageAccess {
  const key = namespaces.join("\n");
  const [access, setAccess] = useState<PageAccess>({ state: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    const scopes: (string | undefined)[] = key ? key.split("\n") : [undefined];
    const api = createProbeApi(model);

    setAccess({ state: "loading" });
    void Promise.allSettled(
      scopes.map((namespace) => api.list({ namespace, reqInit: { signal: controller.signal } }, { limit: 1 })),
    ).then((answers) => {
      const results: [string | undefined, ProbeResult][] = [];

      for (const [index, answer] of answers.entries()) {
        const result = classifyProbe(answer, controller.signal);

        if (!result) return;
        results.push([scopes[index], result]);
      }
      setAccess(combineProbes(results));
    });

    return () => controller.abort();
  }, [model, key]);

  return access;
}

function getStore(model: ClassicPolicyModel): ClassicPolicyStore | undefined {
  try {
    return model.getStore<ClassicPolicy>();
  } catch {
    // The host registers the API of a CRD after the cluster frame has loaded it. The page is an observer, so it
    // renders again once the API is there.
    return undefined;
  }
}

let clusterContext: PolicyStore["context"] | undefined;

/**
 * The namespaced-resource context of the cluster frame, which decides what the stores of the host list. Only a store
 * of the extension API has it: the store that `getStore()` returns is the host's own, without `context`. So the page
 * creates one such store, never loads it, and reads its `context` alone.
 */
function getClusterContext(): PolicyStore["context"] {
  clusterContext ??= new PolicyStore(createProbeApi(Policy) as PolicyApi).context;

  return clusterContext;
}

/** The namespaces the host lists, or none when it sends one list for the whole cluster (SPEC-0001, R7.39). */
function getProbedNamespaces(model: ClassicPolicyModel): string[] {
  if (!model.namespaced) {
    return [];
  }

  const context = getClusterContext();

  return context.isLoadingAll(context.contextNamespaces) ? [] : context.contextNamespaces;
}

/**
 * The State cell renders on its own: the host renders a row again only when its object changes, and the state of
 * every policy also depends on the 1.20 flag, which the other policies of the store set.
 */
const StateCell = observer(({ object, store }: { object: ClassicPolicy; store: ClassicPolicyStore }) => (
  <PolicyState state={getState(object, isKyverno120(store.items))} />
));

function Message({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className={styles.message} data-testid="classic-policies-message">
      <Icon material={icon} />
      <div>{children}</div>
    </div>
  );
}

function describePermission(model: ClassicPolicyModel): string {
  return model.namespaced
    ? `list on ${model.crd.plural}.kyverno.io in a namespace`
    : `list on ${model.crd.plural}.kyverno.io at the cluster scope`;
}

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

const ClassicPoliciesPage = observer(({ model }: { model: ClassicPolicyModel }) => {
  const store = getStore(model);
  const access = useAccessProbe(model, getProbedNamespaces(model));

  let content: ReactNode;

  if (access.state === "not-installed") {
    content = (
      <Message icon="info">
        The Kyverno definitions are not in the cluster: it does not serve {model.crd.plural}.kyverno.io/v1.
      </Message>
    );
  } else if (!store) {
    content = <Spinner center />;
  } else if (access.state === "restricted") {
    content = (
      <Message icon="lock">
        You cannot list {model.crd.title}. Listing them takes the permission {describePermission(model)}.
      </Message>
    );
  } else if (access.state === "failed") {
    content = (
      <Message icon="error_outline">
        The check of the access to {model.crd.title} failed: {access.message}
      </Message>
    );
  } else {
    content = <ClassicPoliciesList model={model} store={store} access={access} />;
  }

  return (
    <div className={styles.page}>
      <div className={styles.notice} data-testid="classic-policies-notice">
        <Badge label="Deprecated" small />
        <span>kyverno.io/v1 is deprecated.</span>
        <span>{NOTICE}</span>
      </div>
      {access.state === "allowed" && access.deniedNamespaces.length > 0 && (
        <div className={styles.notice} data-testid="classic-policies-partial">
          <Icon material="lock" small />
          <span>
            You cannot list {model.crd.title} in {access.deniedNamespaces.join(", ")}. Listing them takes the permission{" "}
            {describePermission(model)}.
          </span>
        </div>
      )}
      {content}
    </div>
  );
});

export const ClusterPoliciesPage = () => <ClassicPoliciesPage model={ClusterPolicy} />;
export const PoliciesPage = () => <ClassicPoliciesPage model={Policy} />;
