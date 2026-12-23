import { Renderer } from "@freelensapp/extensions";
import { getMatchValues } from "../api/classic-policy";
import { formatPolicies } from "../api/policy-exception";
import { PolicyException, PolicyExceptionApi } from "../api/policyexception/policyexception-v2";
import { ListPage } from "../components/list-page";
import styles from "./policy-exceptions.module.scss";

import type { PageAccess } from "../api/access";

const {
  Component: { Badge, KubeObjectAge, KubeObjectListLayout, LinkToNamespace, WithTooltip },
} = Renderer;

export const EXCEPTIONS_NOTICE =
  "Kyverno 1.20 and later do not apply these exceptions, and reject new or changed ones.";

type ExceptionStore = Renderer.K8sApi.KubeObjectStore<PolicyException>;

const formatKinds = (object: PolicyException) => getMatchValues(object.spec.match, "kinds").join(", ");
const yesNo = (value: boolean | undefined) => (value === false ? "No" : "Yes");

function PolicyExceptionsList({ store, access }: { store: ExceptionStore; access: PageAccess }) {
  return (
    <KubeObjectListLayout<PolicyException, PolicyExceptionApi>
      tableId="policyexceptionsTable"
      className={styles.list}
      store={store}
      isReady={access.state !== "loading"}
      sortingCallbacks={{
        name: (object: PolicyException) => object.getName(),
        namespace: (object: PolicyException) => object.getNs() ?? "",
        policies: (object: PolicyException) => formatPolicies(object.spec.exceptions),
        kinds: (object: PolicyException) => formatKinds(object),
        background: (object: PolicyException) => yesNo(object.spec.background),
        age: (object: PolicyException) => object.getCreationTimestamp(),
      }}
      searchFilters={[
        (object: PolicyException) => [...object.getSearchFields(), formatPolicies(object.spec.exceptions)],
      ]}
      // The group tells this kind apart from the `PolicyException` of `policies.kyverno.io`.
      renderHeaderTitle={`${PolicyException.crd.title} (kyverno.io)`}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Policies", sortBy: "policies", className: styles.policies },
        { title: "Kinds", sortBy: "kinds", className: styles.kinds },
        { title: "Background", sortBy: "background", className: styles.flag },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(object: PolicyException) => [
        <WithTooltip key="name">{object.getName()}</WithTooltip>,
        <LinkToNamespace key="namespace" namespace={object.getNs()} />,
        <WithTooltip key="policies">{formatPolicies(object.spec.exceptions)}</WithTooltip>,
        <WithTooltip key="kinds">{formatKinds(object) || "N/A"}</WithTooltip>,
        yesNo(object.spec.background),
        <KubeObjectAge key="age" object={object} />,
      ]}
    />
  );
}

export const PolicyExceptionsPage = () => (
  <ListPage
    model={PolicyException}
    createProbeApi={() =>
      new PolicyExceptionApi({
        objectConstructor: PolicyException,
        autoRegister: false,
      }) as unknown as Renderer.K8sApi.KubeApi<Renderer.K8sApi.KubeObject>
    }
    notice={
      <>
        <Badge label="Deprecated" small />
        <span>kyverno.io/v2 is deprecated.</span>
        <span>{EXCEPTIONS_NOTICE}</span>
      </>
    }
  >
    {(store, access) => <PolicyExceptionsList store={store as ExceptionStore} access={access} />}
  </ListPage>
);
