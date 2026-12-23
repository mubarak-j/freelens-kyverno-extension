// Minimal stub of `@freelensapp/extensions` for unit tests.
//
// The published package is a shim that reads `Common`, `Main` and `Renderer`
// off `globalThis.FreelensExtensionApi`, which the Freelens host sets before it
// loads an extension. A Vitest process has no host, so importing the real
// package throws. `vitest.config.ts` aliases the import to this file instead.
// The package ships no mocks of its own to use in its place.
//
// Only the surface the tests exercise is stubbed here, and only at runtime: the
// tests are type-checked against the real declaration of the package. Extend it
// as your tests need more of the host API.
import { createElement, type ReactNode } from "react";
import { vi } from "vitest";

class LensExtensionKubeObject {
  apiVersion?: string;
  kind?: string;
  metadata?: unknown;
  spec?: unknown;
  status?: unknown;

  constructor(data: Record<string, unknown> = {}) {
    Object.assign(this, data);
  }

  getName(): string {
    return (this.metadata as { name: string }).name;
  }

  getNs(): string | undefined {
    return (this.metadata as { namespace?: string }).namespace;
  }

  // The host returns the store it registered for one of the class's
  // `crd.apiVersions`, and throws when there is none. Without a host there is
  // never one; a test that needs a store spies on `getStore` of its class.
  static getStore(): never {
    throw new Error(`Store for ${this.name} is not registered. Extension won't work correctly.`);
  }
}

// The host's store loads the saved model with `fromStore()` and saves it
// whenever `toJSON()` changes, through a `reaction`. The stub keeps nothing; a
// test that needs that behaviour sets up the reaction itself.
class ExtensionStore<M extends object> {
  constructor(_params: { configName: string; defaults: M }) {}
}

// The host reads the numeric `code` of what a request rejects with, also from the `cause` of an `Error`.
function getStatusCode(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  if ("code" in error && typeof error.code === "number") return error.code;

  return "cause" in error ? getStatusCode(error.cause) : undefined;
}

// The host injects the context of the cluster frame. Without a host there is none: a test that needs it spies on
// the getter of the prototype.
class KubeObjectStore {
  constructor(_api: unknown) {}

  get context(): unknown {
    throw new Error("No cluster frame without a host");
  }
}

// A test answers the probe of a page by spying on `list` of the prototype.
class KubeApi {
  constructor(_options: unknown) {}

  list(): Promise<unknown[] | null> {
    return Promise.resolve([]);
  }
}

// The host's event model, API and store. A test sets the `contextItems` of the store, and answers the probe by spying
// on `list` of the `KubeApi` prototype.
class KubeEvent {
  static readonly apiBase = "/api/v1/events";
}

const eventApi = new KubeApi({});

// A store of the host that a view loads and watches itself. A test sets its items.
const hostStore = (apiBase: string) => ({
  api: { apiBase },
  items: [] as unknown[],
  contextItems: [] as unknown[],
  loadAll: () => Promise.resolve([]),
  subscribe: () => () => undefined,
});

const eventStore = hostStore("/api/v1/events");
const podsStore = hostStore("/api/v1/pods");
const replicaSetStore = hostStore("/apis/apps/v1/replicasets");
const jobStore = hostStore("/apis/batch/v1/jobs");
const namespaceStore = { contextNamespaces: [] as string[] };

type Props = { children?: ReactNode; [key: string]: unknown };

// The host components that the views render, as plain markup: a test reads their text, never their styles.
const text =
  (testId: string) =>
  ({ children }: Props) =>
    createElement("div", { "data-testid": testId }, children);

// The list layout renders the header titles and the cells of each item, or a spinner until it is ready.
// As in the host, a cell belongs to the header entry of the same index, and `data-column` names it.
function KubeObjectListLayout(props: {
  isReady?: boolean;
  // The host shows `items` when it gets them, and the items of the store otherwise.
  items?: unknown[];
  store: { items: unknown[] };
  renderTableHeader: ({ title: string } | undefined)[];
  renderTableContents: (item: unknown) => ReactNode[];
}) {
  if (props.isReady === false) {
    return createElement("div", { "data-testid": "spinner" });
  }

  return createElement(
    "div",
    { "data-testid": "list" },
    createElement("div", null, ...props.renderTableHeader.flatMap((header) => header?.title ?? [])),
    ...(props.items ?? props.store.items).map((item, index) =>
      createElement(
        "div",
        { key: index, "data-testid": "row" },
        ...props
          .renderTableContents(item)
          .map((cell, column) =>
            createElement("span", { key: column, "data-column": props.renderTableHeader[column]?.title }, cell),
          ),
      ),
    ),
  );
}

export const Renderer = {
  K8sApi: {
    LensExtensionKubeObject,
    KubeApi,
    KubeObjectStore,
    KubeEvent,
    eventApi,
    eventStore,
    jobStore,
    namespaceStore,
    podsStore,
    replicaSetStore,
    getStatusCode,
  },
  Component: {
    Badge: ({ label }: { label?: ReactNode }) => createElement("span", null, label),
    DrawerItem: ({ name, hidden, children }: Props & { name?: ReactNode; hidden?: boolean }) =>
      hidden ? null : createElement("div", null, name, ": ", children),
    DrawerTitle: text("drawer-title"),
    Icon: () => null,
    KubeObjectAge: () => "age",
    KubeObjectListLayout,
    LinkToNamespace: ({ namespace }: { namespace?: string }) => namespace,
    NamespaceSelectFilter: () => null,
    LinkToObject: ({ objectRef }: { objectRef?: { name: string } }) => objectRef?.name,
    ReactiveDuration: ({ timestamp }: { timestamp?: string }) => timestamp,
    Spinner: () => createElement("div", { "data-testid": "spinner" }),
    Table: text("table"),
    TableCell: text("table-cell"),
    TableHead: text("table-head"),
    TableRow: text("table-row"),
    WithTooltip: ({ children }: Props) => children,
  },
};

export const Common = {
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
  Store: {
    ExtensionStore,
  },
};
