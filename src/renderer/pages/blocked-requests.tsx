import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { getBlockedTime, isBlockedRequest, type PolicyActions, parseBlockedNote } from "../api/blocked-request";
import { getValidationActions, type ImagePolicyObject } from "../api/image-policy";
import { ImageValidatingPolicy } from "../api/imagevalidatingpolicy/imagevalidatingpolicy-v1";
import { NamespacedImageValidatingPolicy } from "../api/namespacedimagevalidatingpolicy/namespacedimagevalidatingpolicy-v1";
import { type AnyStore, ListPage, type PageKind, type PageModel } from "../components/list-page";
import { PolicyState } from "../components/policy-state";
import styles from "./blocked-requests.module.scss";
import { replaceTotal } from "./image-policies";

const { observer } = MobxReact;

const {
  Component: { KubeObjectListLayout, LinkToNamespace, LinkToObject, ReactiveDuration, WithTooltip },
  K8sApi: { KubeEvent, eventApi, eventStore },
} = Renderer;

type KubeEvent = Renderer.K8sApi.KubeEvent;
type EventStore = Renderer.K8sApi.KubeObjectStore<KubeEvent>;

export const BLOCKED_NOTICE =
  "Kubernetes keeps events for a limited time, one hour by default, so this list shows recent blocked requests only. " +
  "Kyverno records a blocked request of a cluster-scoped policy in the namespace default.";

// The events are the host's own store and API: the page probes the access with the host's API, and registers nothing.
const eventModel: PageModel = {
  namespaced: true,
  apiBase: KubeEvent.apiBase,
  crd: { apiVersions: ["v1"], plural: "events", title: "Events" },
  getStore: () => eventStore as never,
};

export const eventKind: PageKind = {
  model: eventModel,
  createProbeApi: () => eventApi as unknown as Renderer.K8sApi.KubeApi<Renderer.K8sApi.KubeObject>,
};

/**
 * The stores of the image policies, whose actions tell a denied request apart. A kind that the host has not registered
 * has no store. The CEL kinds without a model of the extension are not read: their events stay.
 */
export function getImagePolicyStores(): AnyStore[] {
  return [ImageValidatingPolicy, NamespacedImageValidatingPolicy].flatMap((model) => {
    try {
      return [model.getStore<Renderer.K8sApi.KubeObject>()];
    } catch {
      return [];
    }
  });
}

/** The validation actions of the loaded image policies, by UID. */
export function getPolicyActions(stores: readonly AnyStore[]): PolicyActions {
  const actions = new Map(
    stores.flatMap((store) =>
      store.items.map(
        (policy) => [policy.getId(), getValidationActions(policy as unknown as ImagePolicyObject)] as const,
      ),
    ),
  );

  return (uid) => actions.get(uid);
}

export const resourceOf = (event: KubeEvent) => (event.related ? `${event.related.kind} ${event.related.name}` : "");
const timeOf = (event: KubeEvent) => Date.parse(getBlockedTime(event) ?? "") || 0;

// An observer: it reads the items of the store itself.
const BlockedRequestsList = observer(({ store, isReady }: { store: EventStore; isReady: boolean }) => {
  const policyStores = getImagePolicyStores();
  const policyActions = getPolicyActions(policyStores);
  const items = store.contextItems.filter((event) => isBlockedRequest(event, policyActions));

  return (
    <KubeObjectListLayout<KubeEvent, Renderer.K8sApi.KubeApi<KubeEvent>>
      tableId="blockedrequestsTable"
      className={styles.list}
      store={store}
      dependentStores={policyStores}
      items={items}
      isReady={isReady}
      isSelectable={false}
      customizeHeader={(placeholders) => ({ ...placeholders, info: replaceTotal(placeholders.info, items.length) })}
      tableProps={{ sortSyncWithUrl: false, sortByDefault: { sortBy: "time", orderBy: "desc" } }}
      sortingCallbacks={{
        result: (event: KubeEvent) => parseBlockedNote(event.message).state,
        resource: resourceOf,
        namespace: (event: KubeEvent) => event.related?.namespace ?? "",
        policy: (event: KubeEvent) => event.involvedObject.name,
        rule: (event: KubeEvent) => parseBlockedNote(event.message).rule ?? "",
        time: timeOf,
      }}
      searchFilters={[
        (event: KubeEvent) => [
          resourceOf(event),
          event.related?.namespace ?? "",
          event.involvedObject.name,
          event.message ?? "",
        ],
      ]}
      renderHeaderTitle="Blocked Requests"
      resourceName="Blocked Requests"
      renderTableHeader={[
        { title: "Result", sortBy: "result", className: styles.result },
        { title: "Resource", sortBy: "resource", className: styles.resource },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Policy", sortBy: "policy", className: styles.policy },
        { title: "Rule", sortBy: "rule", className: styles.rule },
        { title: "Message", className: styles.message },
        { title: "Time", sortBy: "time", className: styles.time },
      ]}
      renderTableContents={(event: KubeEvent) => {
        const note = parseBlockedNote(event.message);

        return [
          <PolicyState key="result" state={note.state} />,
          // The request was denied, so the resource does not exist, and has no link.
          <WithTooltip key="resource">{resourceOf(event) || "N/A"}</WithTooltip>,
          event.related?.namespace ? (
            <LinkToNamespace key="namespace" namespace={event.related.namespace} />
          ) : (
            <WithTooltip key="namespace">N/A</WithTooltip>
          ),
          <span key="policy" className={styles.policyCell}>
            <LinkToObject objectRef={event.involvedObject} object={event} />
            <span className={styles.kind}>{event.involvedObject.kind}</span>
          </span>,
          <WithTooltip key="rule">{note.rule ?? "N/A"}</WithTooltip>,
          <WithTooltip key="message">{note.message || "N/A"}</WithTooltip>,
          <ReactiveDuration key="time" timestamp={getBlockedTime(event)} />,
        ];
      }}
    />
  );
});

// The host wraps a registered page in `observer` itself, and rejects a page that already is one.
export const BlockedRequestsPage = () => (
  <ListPage kinds={[eventKind]} notice={<span>{BLOCKED_NOTICE}</span>}>
    {([store]: AnyStore[], isReady) => <BlockedRequestsList store={store as unknown as EventStore} isReady={isReady} />}
  </ListPage>
);
