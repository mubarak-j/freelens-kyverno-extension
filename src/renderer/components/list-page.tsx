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
type AnyStore = Renderer.K8sApi.KubeObjectStore<AnyObject>;

/** The model class of a kind that has a page. */
export interface PageModel {
  readonly namespaced: boolean;
  readonly apiBase: string;
  readonly crd: { readonly apiVersions: string[]; readonly plural: string; readonly title: string };
  getStore<K extends AnyObject>(): Renderer.K8sApi.KubeObjectStore<K>;
}

/**
 * Probes the access to the kind with one list request of `limit: 1` per namespace, or one at the cluster scope for
 * an empty list. It probes again when the namespaces change. The controller is created inside the effect, so the
 * second run of `React.StrictMode` has its own.
 */
function useAccessProbe(createProbeApi: () => AnyApi, model: PageModel, namespaces: readonly string[]): PageAccess {
  const key = namespaces.join("\n");
  const [access, setAccess] = useState<PageAccess>({ state: "loading" });

  // `createProbeApi` is a new function on each render. The model names the kind, and the function follows it.
  useEffect(() => {
    const controller = new AbortController();
    const scopes: (string | undefined)[] = key ? key.split("\n") : [undefined];
    const api = createProbeApi();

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

/** The namespaces the host lists, or none when it sends one list for the whole cluster. */
function getProbedNamespaces(createProbeApi: () => AnyApi, model: PageModel): string[] {
  if (!model.namespaced) {
    return [];
  }

  const context = getClusterContext(createProbeApi);

  return context.isLoadingAll(context.contextNamespaces) ? [] : context.contextNamespaces;
}

function Message({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className={styles.message} data-testid="page-message">
      <Icon material={icon} />
      <div>{children}</div>
    </div>
  );
}

/** `plural.group`, from the API base of the model. */
function getResource(model: PageModel): string {
  const [, , group] = model.apiBase.split("/");

  return `${model.crd.plural}.${group}`;
}

function describePermission(model: PageModel): string {
  return model.namespaced
    ? `list on ${getResource(model)} in a namespace`
    : `list on ${getResource(model)} at the cluster scope`;
}

/**
 * The frame of a list page: the notice of the kind, the access to it, and the list once the user can read it.
 * `createProbeApi` is the one place where the extension creates a `KubeApi`: with `autoRegister: false` the host does
 * not register it, so it does not replace the API the host builds for the kind, and it works before the host
 * registers that API.
 */
export const ListPage = observer(
  ({
    model,
    createProbeApi,
    notice,
    children,
  }: {
    model: PageModel;
    createProbeApi: () => AnyApi;
    notice?: ReactNode;
    children: (store: AnyStore, access: PageAccess) => ReactNode;
  }) => {
    const store = getStore(model);
    const access = useAccessProbe(createProbeApi, model, getProbedNamespaces(createProbeApi, model));

    let content: ReactNode;

    if (access.state === "not-installed") {
      content = (
        <Message icon="info">
          The Kyverno definitions are not in the cluster: it does not serve {getResource(model)}/
          {model.crd.apiVersions[0]?.split("/")[1]}.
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
      content = children(store, access);
    }

    return (
      <div className={styles.page}>
        {notice && (
          <div className={styles.notice} data-testid="page-notice">
            {notice}
          </div>
        )}
        {access.state === "allowed" && access.deniedNamespaces.length > 0 && (
          <div className={styles.notice} data-testid="page-partial">
            <Icon material="lock" small />
            <span>
              You cannot list {model.crd.title} in {access.deniedNamespaces.join(", ")}. Listing them takes the
              permission {describePermission(model)}.
            </span>
          </div>
        )}
        {content}
      </div>
    );
  },
);
