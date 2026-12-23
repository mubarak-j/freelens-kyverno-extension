import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { type ReactNode, useEffect, useState } from "react";
import { classifyProbe, combineProbes, type PageAccess, type ProbeResult } from "../api/access";
import styles from "./list-page.module.scss";

const { observer } = MobxReact;

const {
  Component: { Icon, Spinner },
} = Renderer;

type AnyObject = Renderer.K8sApi.KubeObject;
type AnyApi = Renderer.K8sApi.KubeApi<AnyObject>;
export type AnyStore = Renderer.K8sApi.KubeObjectStore<AnyObject>;

/** The model class of a kind that has a page. */
export interface PageModel {
  readonly namespaced: boolean;
  readonly apiBase: string;
  readonly crd: { readonly apiVersions: string[]; readonly plural: string; readonly title: string };
  getStore<K extends AnyObject>(): Renderer.K8sApi.KubeObjectStore<K>;
}

/**
 * A kind that a page lists. `createProbeApi` is the one place where the extension creates a `KubeApi`: with
 * `autoRegister: false` the host does not register it, so it does not replace the API the host builds for the kind,
 * and it works before the host registers that API.
 */
export interface PageKind {
  model: PageModel;
  createProbeApi: () => AnyApi;
}

const loading: PageAccess = { state: "loading" };

/**
 * Probes the access to each kind with one list request of `limit: 1` per namespace for a namespaced kind, or one at
 * the cluster scope for a cluster-scoped kind or an empty list of namespaces. It probes again when the namespaces
 * change. The controller is created inside the effect, so the second run of `React.StrictMode` has its own.
 */
function useAccessProbes(kinds: readonly PageKind[], namespaces: readonly string[]): PageAccess[] {
  const kindsKey = kinds.map((kind) => kind.model.apiBase).join("\n");
  const namespacesKey = namespaces.join("\n");
  const [accesses, setAccesses] = useState<PageAccess[]>(() => kinds.map(() => loading));

  // `kinds` is a new array on each render. The API bases name the kinds, and `kinds` follows them.
  useEffect(() => {
    const controller = new AbortController();
    const probedNamespaces: (string | undefined)[] = namespacesKey ? namespacesKey.split("\n") : [undefined];

    setAccesses(kinds.map(() => loading));
    void Promise.all(
      kinds.map(async ({ model, createProbeApi }) => {
        const scopes = model.namespaced ? probedNamespaces : [undefined];
        const api = createProbeApi();
        const answers = await Promise.allSettled(
          scopes.map((namespace) => api.list({ namespace, reqInit: { signal: controller.signal } }, { limit: 1 })),
        );
        const results: [string | undefined, ProbeResult][] = [];

        for (const [index, answer] of answers.entries()) {
          const result = classifyProbe(answer, controller.signal);

          if (!result) return undefined;
          results.push([scopes[index], result]);
        }

        return combineProbes(results);
      }),
    ).then((results) => {
      if (results.every((result) => result !== undefined)) setAccesses(results);
    });

    return () => controller.abort();
  }, [kindsKey, namespacesKey]);

  return accesses;
}

function getStore(model: PageModel): AnyStore | undefined {
  try {
    return model.getStore<AnyObject>();
  } catch {
    // The host registers the API of a CRD after the cluster frame has loaded it. The page is an observer, so it
    // renders again once the API is there.
    return undefined;
  }
}

class ContextStore extends Renderer.K8sApi.KubeObjectStore<AnyObject> {}

let clusterContext: AnyStore["context"] | undefined;

/**
 * The namespaced-resource context of the cluster frame, which decides what the stores of the host list. Only a store
 * of the extension API has it: the store that `getStore()` returns is the host's own, without `context`. So the page
 * creates one such store, never loads it, and reads its `context` alone.
 */
function getClusterContext(createProbeApi: () => AnyApi): AnyStore["context"] {
  clusterContext ??= new ContextStore(createProbeApi()).context;

  return clusterContext as AnyStore["context"] & {};
}

/** The namespaces the host lists, or none when it sends one list for the whole cluster or no kind is namespaced. */
function getProbedNamespaces(kinds: readonly PageKind[]): string[] {
  const namespaced = kinds.find((kind) => kind.model.namespaced);

  if (!namespaced) {
    return [];
  }

  const context = getClusterContext(namespaced.createProbeApi);

  return context.isLoadingAll(context.contextNamespaces) ? [] : context.contextNamespaces;
}

/** `plural.group`, from the API base of the model, or `plural` alone for the core group under `/api`. */
function getResource(model: PageModel): string {
  const [, prefix, group] = model.apiBase.split("/");

  return prefix === "api" ? model.crd.plural : `${model.crd.plural}.${group}`;
}

function describePermission(model: PageModel): string {
  return model.namespaced
    ? `list on ${getResource(model)} in a namespace`
    : `list on ${getResource(model)} at the cluster scope`;
}

/** The icon and the text of an access that keeps a kind out of the list, or `undefined` for one that does not. */
function describeAccess(model: PageModel, access: PageAccess): [string, string] | undefined {
  switch (access.state) {
    case "not-installed":
      return [
        "info",
        `The Kyverno definitions are not in the cluster: it does not serve ${getResource(model)}/${model.crd.apiVersions[0]?.split("/")[1]}.`,
      ];
    case "restricted":
      return [
        "lock",
        `You cannot list ${model.crd.title}. Listing them takes the permission ${describePermission(model)}.`,
      ];
    case "failed":
      return ["error_outline", `The check of the access to ${model.crd.title} failed: ${access.message}`];
    default:
      return undefined;
  }
}

function Message({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className={styles.message} data-testid="page-message">
      <Icon material={icon} />
      <div>{children}</div>
    </div>
  );
}

function Notice({ icon, testId, children }: { icon: string; testId: string; children: ReactNode }) {
  return (
    <div className={styles.notice} data-testid={testId}>
      <Icon material={icon} small />
      <span>{children}</span>
    </div>
  );
}

/**
 * The frame of a list page: the notice of the page, the access to each of its kinds, and the list once the user can
 * read one of them. The list gets the stores of the kinds that the user can read, in the order of `kinds`. A kind that
 * the user cannot read gets a line of its own, or the whole page when no kind is left.
 */
export const ListPage = observer(
  ({
    kinds,
    notice,
    children,
  }: {
    kinds: readonly PageKind[];
    notice?: ReactNode;
    children: (stores: AnyStore[], isReady: boolean) => ReactNode;
  }) => {
    const accesses = useAccessProbes(kinds, getProbedNamespaces(kinds));
    const isReady = accesses.every((access) => access.state !== "loading");
    const described = kinds.map((kind, index) => ({
      kind,
      access: accesses[index],
      description: describeAccess(kind.model, accesses[index]),
    }));
    const shown = described.filter(({ description }) => !description);
    const blocked = described.filter(({ description }) => description);
    const stores = shown.map(({ kind }) => getStore(kind.model));

    let content: ReactNode;

    if (shown.length === 0) {
      content = blocked.map(({ kind, description }) => (
        <Message key={kind.model.apiBase} icon={description?.[0] ?? "info"}>
          {description?.[1]}
        </Message>
      ));
    } else if (stores.some((store) => !store)) {
      content = <Spinner center />;
    } else {
      content = children(stores as AnyStore[], isReady);
    }

    return (
      <div className={styles.page}>
        {notice && (
          <div className={styles.notice} data-testid="page-notice">
            {notice}
          </div>
        )}
        {shown.length > 0 &&
          blocked.map(({ kind, description }) => (
            <Notice key={kind.model.apiBase} icon={description?.[0] ?? "info"} testId="page-kind">
              {description?.[1]}
            </Notice>
          ))}
        {described.map(({ kind: { model }, access }) =>
          access.state === "allowed" && access.deniedNamespaces.length > 0 ? (
            <Notice key={model.apiBase} icon="lock" testId="page-partial">
              You cannot list {model.crd.title} in {access.deniedNamespaces.join(", ")}. Listing them takes the
              permission {describePermission(model)}.
            </Notice>
          ) : null,
        )}
        {content}
      </div>
    );
  },
);
