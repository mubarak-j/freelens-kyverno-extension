# AGENTS.md

This file provides guidance to coding agents when working with code in this repository.

## Project Overview

This repository is the Freelens extension for Kyverno. The extension will show Kyverno policies, reports and compliance in Freelens. It is in early development. It shows the lists and details of `ClusterPolicy` and `Policy` (SPEC-0002).

The extension is built on the patterns of the template, freelensapp/freelens-example-extension. If a build, type-check or test pattern is not specific to Kyverno, it follows the template. The Freelens extension docs (`docs/extensions/` in freelensapp/freelens) define the API contract.

- **Language**: TypeScript 7.x
- **Runtime**: Freelens >= 2.2.0 (extension API v2)
- **Toolchain**: Node.js 24.x, pnpm 12.x, yq 4.x and cosign 3.x (`mise.toml`
  with `mise.lock`; Node also in `.nvmrc`)
- **Package manager**: pnpm 12.x (`packageManager`)
- **License**: MIT

## Licensing and provenance constraints (critical)

- This extension is MIT and written from scratch, on the structure of freelens-example-extension.
- Kyverno, its own tools and the other user interfaces for it are functional and domain references only. Never copy code, styles, UI strings, status logic or generated clients from them. Reading their documentation and their CRD schemas to understand fields and semantics is fine; do not reproduce their texts verbatim.
- The TypeScript types of the kinds of Kyverno are written in this repository from the CRD schemas of the reviewed release, never imported or copied.
- Use only official upstream repositories, release images and binaries, at pinned versions. Do not patch, fork or rebuild an upstream project to make the extension work: keep the fix in the extension and in its own setup code, and tell the maintainer what the upstream problem blocks.
- The product name is "Freelens extension for Kyverno". Never present the extension as a product of Kyverno. Kyverno is a trademark of The Linux Foundation. This extension is not affiliated with or endorsed by the Kyverno project or The Linux Foundation (SPEC-0001).

## Development process (binding)

This repository follows the Freelens extension kit, version `v0.1.9`: `https://github.com/freelensapp/freelens-extension-kit/tree/v0.1.9`. It is developed spec first. Before implementing anything, read these, as far as they exist yet:

- `docs/process.md` of the kit: spec before code, documents updated in the same pull request, closure after the merge, manual testing escalation, milestone review.
- `docs/development/ROADMAP.md`: scope and progress. It is the single source of truth for both.
- `docs/development/ARCHITECTURE.md`: how the extension reaches the cluster, what runs in which process, the decisions the specs share.
- `docs/development/DESIGN.md`: the design decisions of this extension. No UI work without reading it.
- `docs/development/TESTING.md`: the test layers, the commands of the test environment and the fixtures.
- `docs/specs/`: one spec per feature. SPEC-0001 is the reconnaissance every other spec builds on.

Rules that hold on top of the process:

- A draft spec is not approval to implement. Approval is recorded in the spec, by role and date, or with the delegation it was given under.
- One small, testable slice per pull request. Do not silently reduce the agreed scope.
- Record in each spec the release of Kyverno it was written against, tag and commit. Behavior present only on its main branch is design guidance.
- A local run is evidence for a pull request, not a status. Never assume or invent a CI result.
- A decision taken while implementing is recorded as such, never attributed to the maintainer.
- Escalate a blocker of scope, safety, compatibility or platform instead of claiming a completion that was not verified.
- What the kit gets wrong, leaves unsaid or makes slower than it needs to be is written in the session notes, "For the kit", and goes back to the kit at the milestone review (`docs/maintenance.md` of the kit, "Improving the kit").

## Safety rules (binding)

- Read-only first. Every feature that writes to a cluster needs its own approved spec.
- Whatever changes the desired state of a resource, interrupts a workload or deletes something first asks for an explicit confirmation, which names the target and lists what will be written. An action that only asks the controller to reconcile again may skip it, if the README declares it and the interface shows its outcome.
- Every write is declared in the README, with the permission it needs.
- Development and tests write only to a disposable kind cluster created by the scripts of this repository. Never use a shared, remote or real cluster as a test target, and never the first or the current context.
- A real cluster is read only when the user named it and authorized the read. Connectivity or an entry in a kubeconfig is not permission.
- Data read from a real environment stay on the machine that read them. They never go into source, fixtures, specs, documents, logs, screenshots, test reports or Git history, and never to an agent, a remote service or hosted CI. Fixtures are synthetic.
- Never store, log or forward credentials or signed URLs.
- The extension never shows the contents of Secrets that a policy or a report refers to.
- The extension never reads the metrics or other endpoints of Kyverno, and never a service proxy.
- The extension never decides from a `SelfSubjectRulesReview` that a user can read a cluster-scoped kind. The review overstates that access (SPEC-0001, P5.6). A view acts on the answer of the list itself.
- The test clusters are the kind clusters that the scripts of `scripts/e2e/` create (SPEC-0003). `kyverno-definitions`, from `pnpm e2e:cluster:up:definitions`, holds the Kyverno CRDs and no controller. Its kubeconfig is `.e2e/kyverno-definitions.kubeconfig`. `kyverno`, from `pnpm e2e:cluster:up`, runs Kyverno. Its kubeconfig is `.e2e/kubeconfig`. Every command that reaches a test cluster names its kubeconfig and the context `kind-<cluster>`. Never rely on the current context.
- The restricted user of `integration/environment/` has a kubeconfig of its own, `.e2e/<cluster>-restricted.kubeconfig`, with a token that lasts 24 hours. Never print, upload or commit it.

## Text rules

- Project documents, comments and UI text are in English.
- No emoji in Markdown, comments, UI strings, commit messages or pull request text.
- No em dash anywhere: use commas, colons, parentheses or full stops.
- No Conventional Commits prefixes in commit subjects or pull request titles.
- Do not name other software that does the same job, and do not mention individuals apart from authorship, in any file meant for publication: documents, comments, fixtures, screenshots, package metadata, release notes. Authorship is the package fields, the license and the "Authors" section of the README. Describe what the extension does factually, without claims of priority or superiority.

## Common Commands

```bash
# Type checking
pnpm type:check           # Every program: sources, tests, tooling, integration, environments (type:check:<name> runs one)

# Linting & formatting
pnpm biome:check          # Alias lint:check. TypeScript/TSX, JS, JSON, CSS, SCSS, HTML, SVG, YAML, Markdown (biome)
pnpm biome:fix            # Alias lint:fix. Auto-fix the formats above
pnpm trunk:check          # TOML, shell, workflows, yamllint, and Biome again (changed files)
pnpm trunk:fix            # Auto-fix TOML, shell, and the Biome formats
pnpm knip:check           # Unused files, unused and unlisted dependencies (knip)

# Tests
pnpm test:unit            # vitest
pnpm test:integration     # vitest, against Freelens dev with a test cluster

# Build
pnpm build                # Both Vite runs, without the type check
pnpm dev                  # Both Vite runs in watch mode, for a directory install

# Test environment
pnpm e2e:cluster:up:definitions  # kind cluster "kyverno-definitions": the Kyverno CRDs, no controller, the restricted user
pnpm e2e:cluster:up        # kind cluster "kyverno": Kyverno 1.19.2, examples/environment, upgrade to 1.20.0, the restricted user
pnpm e2e:cluster:up --no-upgrade  # The same, staying on Kyverno 1.19.2
pnpm e2e:cluster:down      # Delete the cluster "kyverno", and nothing else
pnpm e2e:cluster:down --definitions  # Delete the cluster "kyverno-definitions", and nothing else

# Pack and clean
pnpm pack:dev             # Bump prerelease version, build, and create .tgz for install in Freelens app
pnpm clean                # Clean dist/
pnpm clean:dts            # Remove generated *.d.css.ts and *.d.scss.ts files
pnpm clean:all            # Clean everything (dist, dts, node_modules, tgz)
```

## Architecture

```text
src/
  main/index.ts                  # Main entry (Main.LensExtension), empty
  renderer/index.tsx             # Renderer entry (Renderer.LensExtension): pages, menus, details, custom resources
  renderer/api/                  # Models, shared types, the classifier of classic policies, the access probe
  renderer/pages/                # List pages
  renderer/details/              # Details panels
  renderer/components/           # Components that pages and details share
  renderer/icons/                # The icon of the root entry
  common/                        # Code shared by main and renderer, none yet
test/freelens-extensions.ts      # Runtime stub of @freelensapp/extensions for Vitest
environment-tests/               # Probes for the per-environment programs
build/                           # Vite plugins: host modules, standard decorators, CSS module declarations
integration/__tests__/           # The sessions, run against Freelens dev over CDP, and their shared module
integration/environment/         # The namespaces and the restricted user of both test clusters
integration/fixtures/            # The objects that the sessions place, with their status apart
examples/environment/            # Synthetic objects of the test environment, applied with kubectl apply -k
scripts/e2e/                     # Scripts of the test environment, and the pins in versions.yaml
docs/development/ROADMAP.md      # Scope and progress
docs/development/ARCHITECTURE.md # How the extension reaches the cluster, what runs where, the decisions the specs share
docs/development/TESTING.md      # The test layers, the two test clusters, the fixtures
docs/development/TOOLING.md      # The reference sections of the template's guide: build, TypeScript, lint, CI, Freelens dev
docs/specs/                      # One spec per feature, SPEC-0001 the reconnaissance
```

Build output goes to `dist/`: `main.js`, `renderer.js` and `renderer.css`, with source maps. `main` and `renderer` in `package.json` point at the two entries.

The helpers of the integration tests look for the sidebar entry of the page `kyverno`. The first cluster page of the extension uses this page id.

## Code patterns, short form

The full text, with the reason for each rule, is in [`docs/development/PATTERNS.md`](docs/development/PATTERNS.md). A reference to "CRD KubeObject Pattern", "Adding an API", "Renderer Components" or "Rules That Fail Silently" "in AGENTS.md" means that file. Read the section before you change the code it covers.

- A model is one file per kind and API version, `src/renderer/api/<kind>/<kind>-<version>.ts`, a subclass of `Renderer.K8sApi.LensExtensionKubeObject`. It has `static readonly` `kind`, `namespaced`, `apiBase` and `crd`, and `declare kind` and `declare apiVersion` as literals.
- Per-object logic is a `static` method that takes the object. Never add an instance method: the objects come from the host's store, and the call throws.
- The store comes from the host through `MyKind.getStore()`. The access probe of a page is the one place that creates a `KubeApi` subclass, with `autoRegister: false`.
- Register details with `Renderer.K8sApi.detailsFor` and menu items with `Renderer.K8sApi.menuItemFor`. List a model in `customResources` only if its kind has a page.
- A new kind or version follows the eight steps of "Adding an API", spec first. Write its types from the controller's sources at the release the spec records.
- Pages and details panels are `observer` components. The host wraps each one in an error boundary, so the extension has none of its own.
- A cluster page gets the extension from its registration, because the host passes `params` only.

## Rules That Fail Silently, short form

Each of these compiles and passes the build when it is broken. The full text is in `docs/development/PATTERNS.md`.

- Import `react`, `react-dom`, `mobx` and `mobx-react` by their bare ids. The build maps them to the host's single copy.
- An observable field is `@observable accessor`, with no `makeObservable(this)`.
- A store's `toJSON()` returns plain data, for example `toJS(...)`.
- Renderer and common code use no Node and no Electron.
- The build emits one CSS asset, `dist/renderer.css`.
- Each environment has its own tsconfig, with only its runtime's `lib` and `types`.
- A component that chooses the version through `getStore()` is an `observer`.
- An `@observer` class component reads `this.props` only in `render()`.
- A memo over a store's items is keyed on the ids and `resourceVersion`s, not on the array.
- An effect creates the `AbortController` and the watches that its cleanup releases.
- `main` is ESM, and the entries in `package.json` stay unchanged while `pnpm dev` runs.
- Main is built for Rolldown's `node` platform, with `__dirname` and `__filename` defined, so a bundled CommonJS package loads.

Neither `pnpm build` nor `pnpm dev` runs the type check. Run `pnpm type:check` before you commit.

## Reference sections

These sections of the template's guide are in [`docs/development/TOOLING.md`](docs/development/TOOLING.md), word for word. A reference to one of them "in AGENTS.md" means that file. Read the section that the work touches.

- "Versions and dependencies" (the stack, Renovate, pnpm settings, the host-provided libraries), from "Project Overview"
- "Build", with "Modules provided by the host", "Process-specific settings", "Decorators", "CSS" and "CSS module declarations"
- "TypeScript", with "Main, renderer and common", "Asset imports", "Environment tests" and "Tests and tooling"
- "Lint and CI", with "Biome", "Knip", "Workflows" and "Test Reports"
- "Checking the Extension in Freelens Dev", with "Installing the checkout", "Driving the UI" and "Reading the console"
- "Troubleshooting"

Read specs and other long documents by section, not whole.

## Code Style

- **Biome** formats **TypeScript/TSX, JS, JSON, CSS, SCSS, HTML, SVG, YAML, Markdown**: double quotes, semicolons, trailing commas, 2-space indent, 120 char line width — use `pnpm biome:fix`
- **Trunk** formats **TOML and shell scripts**, and runs the linters for formats not covered by Biome (yamllint, actionlint, shellcheck) — use `pnpm trunk:fix`
- Import order (enforced by biome organizeImports): built-in modules → `@freelensapp/**` → packages → relative paths
- React 19; JSX compiles to `react/jsx-runtime` imports, which the build maps to the host's React
- **No emoji** in Markdown files (`.md`), comments, or any source code

## Security

Never read, display, reference, or include the contents of `.env`, `.env.*`, `.envrc`, `.npmrc`, `*.jks`, `*.keystore`, `*.p12`, `*.pfx`, `*.pem` or `*.key`, even if they are open in the editor. The same list is in `.gitignore` and in the `permissions.deny` rules of `.claude/settings.json`. Change all three together. The rules are native permissions, not a hook, because a hook runs a process in a working tree that may be an untrusted pull request.

## Best Practices

1. Follow existing patterns: search for a similar implementation before you write a new one.
2. Before you commit, run `pnpm lint:fix && pnpm type:check && pnpm test:unit`.
3. If you doubt the cached state, run `pnpm clean:all && pnpm install && pnpm build`.
4. **Do not use Anthropic Fable for coding tasks** — Fable may be used only for planning,
   analysis, and thinking through problems. When writing or editing code,
   use standard editing tools instead.
