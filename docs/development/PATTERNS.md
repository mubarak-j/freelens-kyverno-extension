# Extension patterns

The patterns of the extension's code, moved from `AGENTS.md`. Read the section that the work touches. `AGENTS.md` keeps a short form of each rule.

## CRD KubeObject Pattern

`ClusterPolicy` and `Policy` at `kyverno.io/v1` are modeled. This section gives the pattern that every model follows.

A model is a subclass of `Renderer.K8sApi.LensExtensionKubeObject`, one file per kind and API version: `src/renderer/api/<kind>/<kind>-<version>.ts`.

The host reads the model's metadata from the class, through `static readonly` properties. The objects it hands to the extension come from the host's store for the resource. This is true in a list, a details panel and a menu item. They are instances of the host's `KubeObject`, not of the extension's subclass. The methods of `KubeObject` itself are there (`getName()`, `getNs()`, `getCreationTimestamp()`, `getSearchFields()`). A method that the subclass defines is not there, and a call to it throws. So:

- **Metadata**: `static readonly` `kind`, `namespaced`, `apiBase` and `crd`.
- **Instance type**: `declare kind` and `declare apiVersion`, with the kind and version of the class as literals. Two versions of a kind usually differ only in optional fields. Without the literals, their classes are assignable to each other. Then `detailsFor` and `menuItemFor` accept a component written for the other version (see "Renderer Components"). `declare` emits nothing, so the runtime object stays the host's.
- **Per-object logic**: a `static` method that takes the object, such as `MyKind.isReady(object)`.
- **Fields**: read `object.spec` and `object.status` through the typed spec and status interfaces of the model.
- **Forbidden**: instance methods on the subclass, `as any`, and a fallback such as `typeof (object as any).isReady === "function" ? ...`, which always takes the fallback.

In this sketch, `MyKind`, its group and its fields are placeholders:

```typescript
export class MyKind extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  MyKindStatus,
  MyKindSpec
> {
  declare kind: "MyKind";
  declare apiVersion: "group.example.io/v1";

  static readonly kind = "MyKind";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/group.example.io/v1/mykinds";

  static readonly crd = {
    apiVersions: ["group.example.io/v1"],
    plural: "mykinds",
    singular: "mykind",
    shortNames: ["mk"],
    title: "My Kinds",
  };

  static isReady(object: MyKind): boolean {
    return object.status?.ready ?? false;
  }
}

export class MyKindApi extends Renderer.K8sApi.KubeApi<MyKind> {}
export class MyKindStore extends Renderer.K8sApi.KubeObjectStore<MyKind, MyKindApi> {}
```

The file also exports a `KubeApi` and a `KubeObjectStore` subclass. The list page uses the `KubeApi` type for `KubeObjectListLayout`. Neither class is instantiated: the store comes from the host, through `MyKind.getStore()`. The one exception is the access probe of a page. It creates the `KubeApi` subclass with `autoRegister: false`, so the host does not register it in place of its own API for the kind (`src/renderer/components/list-page.tsx`, with the `createProbeApi` of each page).

`src/renderer/index.tsx` registers the details panel of each version in `kubeObjectDetailItems` with `Renderer.K8sApi.detailsFor`. It registers each menu item in `kubeObjectMenuItems` with `Renderer.K8sApi.menuItemFor`. Both helpers take `kind` and `crd.apiVersions` from the model class. Pages go into `clusterPages` and `clusterPageMenus`.

If a kind is served in more than one API version, one page shows the newest version that the cluster serves. The template makes such a page with `createAvailableVersionPage`. This repository removed it with the example feature. The first feature that needs it brings it back from the template.

`customResources` lists the model classes of the kinds that have a page. The host reads the group and plural from the `crd` of each class. While the extension is enabled, the host leaves the resource out of the Custom Resources tree of the cluster sidebar. Otherwise the resource is listed a second time next to the page of the extension. The definition stays in the Definitions list. The host's own list and details stay reachable by URL and from the command palette. If the extension only decorates a model, with a details panel or a menu item and no page, the model stays out of the field. Registered there, it leaves the tree with nothing in its place. The host rejects an entry it cannot read: no `kind`, no `crd` or `apiBase`, or a core-group resource. Then it logs an error, and the resource stays in the tree (contract C6 of `api.md`).

A component that chooses a version through `getStore()` is an `observer`. `getStore()` reads the host's API registry, which is observable. The host registers the APIs of a CRD only after the cluster frame loads the CRDs. If a cluster opens, Freelens restores the last page, so the page often renders before that. If the page is an `observer`, it renders again as soon as the version is served. Otherwise it shows "not available" until the user opens another page and comes back.

### Adding an API

A new kind, or a new version of a kind, takes the same set of files, one per version. The steps, in order:

1. **The types.** They follow the API of the controller that serves the resource, read from its sources at the releases that the test clusters run (`scripts/e2e/versions.yaml`). Never write them from memory. If the controller is written with kubebuilder, read the Go types. Otherwise read the `openAPIV3Schema` of the CRD.
   - Every Go struct has a TypeScript interface of the same name, with the same fields under their `json` names.
   - If the CRD does not require a field, the field is optional in the interface. `controller-gen` decides that from the markers, not from the `json` tag. `+required` (or `+kubebuilder:validation:Required`) makes the field required. `+optional` (or `+kubebuilder:validation:Optional`) makes it optional, whatever the tag says. A field without a marker is optional with `omitempty` and required without it. The exception is a package that sets `+kubebuilder:validation:Optional`, which makes every such field optional. Current API conventions pair `+required` with `omitempty`, so `omitempty` alone does not make a field optional. If the types come from the `openAPIV3Schema`, a field is required when it is in the `required` list of its object. The generated CRD settles any doubt.
   - The API server validates every object against the CRD, so a required field is present. The one exception is a field that a newer CRD made required, on an object stored before. If such a field is missing, a list column or details panel shows `-`, and the type does not allow for it.
   - Every `+kubebuilder:validation:Enum` (an `enum` in the schema) is a string-literal union type alias, used by the fields that have it, such as `export type FailurePolicy = "Fail" | "Ignore";`.
   - If several kinds or versions share a type, it goes to `src/renderer/api/types.ts`. It has the fields of every version it covers, optional where one of them omits it.
   - A new version of a kind starts as a copy of the files of the newest version. The diff of the Go types between the two releases says what changes.
2. **The model**, `src/renderer/api/<kind>/<kind>-<version>.ts`, as in "CRD KubeObject Pattern": the class with the `static readonly` metadata, the `declare kind` and `declare apiVersion` literals, `static` helpers for the per-object logic, and the `KubeApi` and `KubeObjectStore` subclasses. `apiBase`, `crd.apiVersions` and `declare apiVersion` name the group and version. `crd` names the plural, singular and short names of the CRD.
3. **The list page** per version in `src/renderer/pages/`, registered once per kind in `clusterPages` and `clusterPageMenus`. If the kind has more than one version, one page picks the newest served version, as above.
4. **The details panel** per version in `src/renderer/details/`, registered in `kubeObjectDetailItems` with `Renderer.K8sApi.detailsFor` and the model class of the version.
5. **Menu items** per version in `src/renderer/menus/`, registered in `kubeObjectMenuItems` with `Renderer.K8sApi.menuItemFor` and the model class of the version. Add only what the resource supports. A write needs an explicit go from the maintainer (see "Safety rules").
6. **`customResources`**: the model class of every version that has a page.
7. **Tests** for the static helpers, next to the model, and for any logic in the page or panel. If a test reaches a member of the host, that member goes into the stub, as small as the test needs.
8. **`examples/environment/`**: synthetic test objects of the kind, applied with `kubectl apply -k`. The CRDs come from the official chart, never as a copy. Update the Supported APIs, Permissions, Features and Limits sections of `README.md`.

Then test the result in Freelens dev ("Checking the Extension in Freelens Dev"). The page lists the test object, and the details show every field. The menu items work, and the resource is gone from the Custom Resources tree.

## Renderer Components

- Pages and details panels are `observer` components from `mobx-react`, which the build maps to the host's copy.
- The host renders every component the extension registers inside an error boundary of its own, from Freelens 2.2 on
  (contract C6 of `api.md`), so the extension wraps none and has no boundary of its own. An error a component throws
  while React renders it, in a lifecycle method or in an effect, replaces that component alone, and the host's UI
  around it stays: the host's error view, the one of `Renderer.Component.ErrorBoundary`, takes the place of a page or
  a panel, and nothing that of a menu item, a preference's `Input` or `Hint`, a sidebar icon or another small slot.
  The host logs the error with the extension's name, the field and the component stack. A details panel or a menu
  item that failed renders again when the host passes a new `object`, any other component when the host mounts it
  again.
  - The boundary also catches what a callback such as `renderTableContents`, `getItems` or `customizeHeader` of
    `KubeObjectListLayout` throws: the host calls it while it renders a component inside the extension's page.
  - An error in an event handler or in asynchronous code, such as a failed `store.patch` of a menu item's `onClick`,
    does not reach a boundary and stays the extension's to handle.
  - On a release before 2.2 the same error replaces the host's nearest boundary, often the whole root window or the
    whole cluster view, so `engines.freelens` does not admit one (`^2.2.0`).
- Pages, details and menu items import their CSS module for the class names only, with no `?inline` import and no
  `<style>` tag; the rules reach the page through `renderer.css` (see "CSS").
- CSS modules get TypeScript declarations (`*.module.d.scss.ts` here, `*.module.d.css.ts` for a plain CSS module),
  written during the renderer build (see "CSS module declarations"). They are committed, because `pnpm type:check` and
  `type-check.yaml` run without a build; commit the regenerated file with a change to its CSS module. `pnpm clean:dts`
  removes them.
- Icons are SVG files imported with `?raw` and rendered by `Renderer.Component.Icon` through its `svg` prop.
- The `kubeObjectDetailItems` and `kubeObjectMenuItems` registrations in `src/renderer/index.tsx` are made by
  `Renderer.K8sApi.detailsFor(MyKind, { priority: 10, Details })` and
  `Renderer.K8sApi.menuItemFor(MyKind, { MenuItem })`, not written out with `kind` and `apiVersions`. The helper takes
  both from the model class and types the props of `Details` and `MenuItem` from it, so a wrapper that passes more
  props, such as `(props) => <Details {...props} extension={this} />`, needs no props annotation, and a component
  written for another model fails the type check. The
  check is structural: it tells two versions of one kind apart only by the `declare apiVersion` literal of each model
  ("CRD KubeObject Pattern").
- The props of a details panel are, or extend, `Renderer.Component.KubeObjectDetailsProps<MyKind>`, and those of a menu
  item `Common.Types.KubeObjectMenuItemProps<MyKind>`: the concrete model class, never `any`, and only what the host
  passes. A menu item does not extend `Renderer.Component.KubeObjectMenuProps`, the props of the host's whole
  `KubeObjectMenu` (`id`, `editable`, `removable`, `onMenuReady` and more). That compiles, because both require only
  `object`, and the item then promises props the host never passes.
- The host renders a cluster page with `params` only. A page that needs the extension gets it from the registration
  (`Page: () => <MyKindsPage extension={this} />`), with the page component created once, outside the registration.
  `PageComponents.Page` is typed with the props the host passes, `Common.Types.PageComponentProps`, so the type check
  rejects a page that requires another prop. It does not reject one that declares another prop as optional next to
  `params`; that prop is `undefined`.
- When porting another extension from v1, expect the type check to reject `clusterPages` and `globalPages`
  registrations that compiled under v1 and get `undefined` at runtime:
  - a component that requires props, passed as the page itself, such as `Page: MyPage` where `MyPage` takes
    `extension`;
  - a wrapper that declares the prop instead of passing it: `Page: (props: { extension: ... }) => <MyPage {...props} />`;
  - a page whose props type names its parameters (`{ params?: { query: PageParam } }`).

  Pass what the page needs from the registration, as above, rather than loosening the props type. A page that reads a
  named parameter takes `Common.Types.PageComponentProps` and reads `params.<name>.get()`: the host knows the names
  only from the registration's `params`, at runtime. The other registered components are typed the same way:
  `appPreferences` `Input` and `Hint` get no props, and a `kubeObjectMenuItems` `MenuItem` gets `object` and `toolbar`.

## Rules That Fail Silently

Each of these compiles when it is broken, and breaks the extension at runtime
or not visibly at all. The sections named in parentheses explain the
mechanism; this is the list to check a change against.

- **The host's React and mobx, one copy each.** Import `react`, `react-dom`,
  `mobx` and `mobx-react` by their bare module ids. A second React throws
  `invalid hook call`; a second mobx throws nothing, and the host never reacts
  to its observables. The build fails on the ways a second copy gets in
  ("Modules provided by the host").
- **Standard decorators.** An observable field is `@observable accessor`, and
  the class does not call `makeObservable(this)`. Without `accessor` the
  production build of mobx leaves the field unobservable; a unit test that
  imports the class fails ("Decorators").
- **A store's `toJSON()` returns plain data.** The host saves the model to
  disk as JSON, which accepts a mobx proxy, and sends it to every frame
  through IPC, whose structured clone does not. A deeply observable object or
  array returned as it is makes Electron write `Error sending from
  webContents:` and `Error sending from webFrameMain:` to stderr at every
  change of the store, outside the log of Freelens, and the message does not
  reach the frames. Return `toJS(...)` of such a field, or a copy.
- **No Node or Electron in renderer and common code.** They are `undefined` in
  the renderer. The build fails on an import, `pnpm type:check` on a global
  ("Process-specific settings").
- **One CSS asset, `dist/renderer.css`.** Any other name, or a second asset,
  leaves the extension unstyled. Nothing checks it; look at `dist/` after a
  change to the CSS setup ("CSS").
- **One tsconfig per environment.** Each program has only its runtime's `lib`
  and `types`, and no declaration may load Node into the renderer or the DOM
  into main; otherwise a wrong API type-checks and is `undefined` at runtime.
  The environment tests fail on a leak ("TypeScript").
- **No instance method on a KubeObject subclass.** The objects from the host
  do not have it, and the call throws. Nothing checks it
  ("CRD KubeObject Pattern").
- **A component that chooses the version through `getStore()` is an
  `observer`.** The host registers a CRD's APIs after the cluster frame has
  loaded the CRDs; a component that is not an `observer` and rendered before
  then shows the kind as not installed until the user navigates away and back.
  Only a test whose `getStore` reads an observable shows it
  ("CRD KubeObject Pattern").
- **`this.props` of an `@observer` class component only in its `render()`.**
  Under mobx-react 10 they are not observable. A `@computed` getter that reads
  them, or a method the host calls from its own derivations (`getItems` and
  `customizeHeader` of `KubeObjectListLayout`), throws
  `[mobx-react] Cannot read "X.props" in a reactive context` when the page
  renders, and the host shows its error view in place of the page. The type
  check, the build and unit tests in a Node environment pass. Read the values
  in `render()` and hand them to the callback, or make the component a
  function component
  ("MobX 7 and mobx-react 10 (standard decorators only)" in Freelens's
  `migrating-from-v1.md`).
- **A memo over a store's items is keyed on something that changes with
  them.** The host keeps one observable array per store and updates it in
  place, with `replace` and `splice`, so `store.items` stays the same array
  while the objects in it change. A `useMemo` keyed on it, or on a prop that
  holds it, is computed once, and an open view keeps the objects it was opened
  with. An `observer` that reads the items while it renders follows them; a
  memo needs a key such as the ids and `resourceVersion`s of the objects. It
  shows only on a cluster whose objects change while the view is open.
- **An effect creates what its cleanup aborts or releases.** Freelens dev
  renders in `React.StrictMode`, which runs an effect, cleans it up and runs
  it again on the same instance. An `AbortController` kept in a `useRef` is
  aborted by the first cleanup, and every request of the second run with it;
  the host takes an aborted `loadAll` for no failure, so the view shows
  nothing and logs nothing. Create the controller, and the list of watches to
  release, inside the effect. The production build has no `StrictMode`, so
  only Freelens dev shows it, and only in a view that loads stores no other
  page has loaded before it.
- **A cluster page gets the extension from its registration.** The host passes
  `params` only. The type check rejects a page that requires another prop, but
  not one that declares it optional ("Renderer Components").
- **An ESM `main`, and the entries in `package.json` unchanged while
  `pnpm dev` runs.** The host refuses to reload a CommonJS main and logs why,
  and it watches only the entries it started with, so a manifest change needs
  Freelens restarted.
- **A bundled CommonJS package loads in the ESM main.** Main is built for
  Rolldown's `node` platform, which gives it a `require`, and defines
  `__dirname` and `__filename`. Without either, the package throws when
  Freelens evaluates `dist/main.js`, and the extension does not activate;
  `pnpm build` and `pnpm type:check` pass ("Process-specific settings").

Neither `pnpm build` nor `pnpm dev` runs the type check, so a Node global in
renderer code passes them; `pnpm type:check` and `type-check.yaml` catch it.

## Electron Multi-Process

Extensions run in the same multi-process model as the Freelens host:

- **Main process** (`src/main/`) — Node.js environment, extension lifecycle, cluster connectivity
- **Renderer process** (`src/renderer/`) — Chromium browser, UI components

Code in `src/common/` is shared between both processes.
