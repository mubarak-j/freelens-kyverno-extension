import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import {
  getImageMessage,
  getImageState,
  getValidationActions,
  type ImagePolicyObject,
  isAdmission,
  isBackground,
} from "../api/image-policy";
import { ImageValidatingPolicy, ImageValidatingPolicyApi } from "../api/imagevalidatingpolicy/imagevalidatingpolicy-v1";
import {
  NamespacedImageValidatingPolicy,
  NamespacedImageValidatingPolicyApi,
} from "../api/namespacedimagevalidatingpolicy/namespacedimagevalidatingpolicy-v1";
import { type AnyStore, ListPage, type PageKind } from "../components/list-page";
import { PolicyState } from "../components/policy-state";
import styles from "./classic-policies.module.scss";

const { observer } = MobxReact;

const {
  Component: { Badge, KubeObjectAge, KubeObjectListLayout, LinkToNamespace, WithTooltip },
} = Renderer;

type ImagePolicy = ImageValidatingPolicy | NamespacedImageValidatingPolicy;
type ImagePolicyStore = Renderer.K8sApi.KubeObjectStore<ImagePolicy>;
type AnyApi = Renderer.K8sApi.KubeApi<Renderer.K8sApi.KubeObject>;
type HeaderInfo = Renderer.Component.HeaderPlaceholders["info"];

// The namespaced kind comes first: its store drives the table, so the header keeps the namespace filter.
const kinds: PageKind[] = [
  {
    model: NamespacedImageValidatingPolicy,
    createProbeApi: () =>
      new NamespacedImageValidatingPolicyApi({
        objectConstructor: NamespacedImageValidatingPolicy,
        autoRegister: false,
      }) as unknown as AnyApi,
  },
  {
    model: ImageValidatingPolicy,
    createProbeApi: () =>
      new ImageValidatingPolicyApi({
        objectConstructor: ImageValidatingPolicy,
        autoRegister: false,
      }) as unknown as AnyApi,
  },
];

const yesNo = (value: boolean) => (value ? "Yes" : "No");
const formatActions = (policy: ImagePolicyObject) => getValidationActions(policy).join(", ");
const formatCount = (count: number) => (count === 1 ? "1 item" : `${count} items`);

/**
 * The count of the list header with the total of both kinds. The host counts the items of the main store only: as
 * `N items` without a filter, and as `Filtered: n / N` with one, where `n` already counts the rows shown. The host
 * wraps that text in a fragment with its load errors before a customizer of the page sees it, so the search descends.
 */
export function replaceTotal(info: HeaderInfo, total: number): HeaderInfo {
  if (typeof info === "string") {
    return /^\d+ items?$/.test(info) ? formatCount(total) : info.replace(/\/ \d+$/, `/ ${total}`);
  }

  if (!isValidElement(info)) {
    return info;
  }

  const element = info as ReactElement<{ children?: ReactNode }>;

  if (element.props.children === undefined) {
    return element;
  }

  const children = Children.toArray(element.props.children).map((child) => replaceTotal(child as HeaderInfo, total));

  return cloneElement(element, {}, ...children);
}

/** The cluster-scoped policies first, then the namespaced ones, each in the order of its store. */
export function orderByScope<T extends { getNs(): string | undefined }>(items: readonly T[]): T[] {
  return [...items].sort((left, right) => Number(Boolean(left.getNs())) - Number(Boolean(right.getNs())));
}

// An observer: it reads the items of the stores itself.
const ImagePoliciesList = observer(({ stores, isReady }: { stores: ImagePolicyStore[]; isReady: boolean }) => {
  // A namespace filter narrows the namespaced policies only: a cluster-scoped policy applies in every namespace.
  const items = orderByScope(stores.flatMap((store) => store.contextItems));

  return (
    <KubeObjectListLayout<ImagePolicy, Renderer.K8sApi.KubeApi<ImagePolicy>>
      tableId="imagevalidatingpoliciesTable"
      className={styles.list}
      store={stores[0]}
      dependentStores={stores.slice(1)}
      items={items}
      isReady={isReady}
      customizeHeader={(placeholders) => ({ ...placeholders, info: replaceTotal(placeholders.info, items.length) })}
      sortingCallbacks={{
        name: (object: ImagePolicy) => object.getName(),
        namespace: (object: ImagePolicy) => object.getNs() ?? "",
        action: (object: ImagePolicy) => formatActions(object),
        background: (object: ImagePolicy) => yesNo(isBackground(object)),
        admission: (object: ImagePolicy) => yesNo(isAdmission(object)),
        rules: (object: ImagePolicy) => object.spec.validations?.length ?? 0,
        state: (object: ImagePolicy) => getImageState(object),
        message: (object: ImagePolicy) => getImageMessage(object) ?? "",
        age: (object: ImagePolicy) => object.getCreationTimestamp(),
      }}
      searchFilters={[(object: ImagePolicy) => object.getSearchFields()]}
      renderHeaderTitle={ImageValidatingPolicy.crd.title}
      // The host names the search box after the kind of the main store, the namespaced one.
      resourceName={ImageValidatingPolicy.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Actions", sortBy: "action", className: styles.action },
        { title: "Background", sortBy: "background", className: styles.flag },
        { title: "Admission", sortBy: "admission", className: styles.flag },
        { title: "Validations", sortBy: "rules", className: styles.flag },
        { title: "State", sortBy: "state", className: styles.state },
        { title: "Message", sortBy: "message", className: styles.messageCell },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(object: ImagePolicy) => [
        <WithTooltip key="name">{object.getName()}</WithTooltip>,
        object.getNs() ? (
          <LinkToNamespace key="namespace" namespace={object.getNs()} />
        ) : (
          <Badge key="namespace" label="Cluster" small />
        ),
        <WithTooltip key="action">{formatActions(object)}</WithTooltip>,
        yesNo(isBackground(object)),
        yesNo(isAdmission(object)),
        String(object.spec.validations?.length ?? 0),
        <PolicyState key="state" state={getImageState(object)} />,
        <WithTooltip key="message">{getImageMessage(object) ?? "N/A"}</WithTooltip>,
        <KubeObjectAge key="age" object={object} />,
      ]}
    />
  );
});

// The host wraps a registered page in `observer` itself, and rejects a page that already is one.
export const ImageValidatingPoliciesPage = () => (
  <ListPage kinds={kinds}>
    {(stores: AnyStore[], isReady) => <ImagePoliciesList stores={stores as ImagePolicyStore[]} isReady={isReady} />}
  </ListPage>
);
