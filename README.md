# Freelens extension for Kyverno

The npm package is `@mubarak-j/freelens-kyverno-extension`.

[![Home](https://img.shields.io/badge/Home-freelens.app-02a7a0)](https://freelens.app)
[![Release](https://img.shields.io/github/v/release/mubarak-j/freelens-kyverno-extension?display_name=tag&sort=semver)](https://github.com/mubarak-j/freelens-kyverno-extension)
[![npm](https://img.shields.io/npm/v/@mubarak-j/freelens-kyverno-extension.svg)](https://www.npmjs.com/package/@mubarak-j/freelens-kyverno-extension)
[![Integration tests](https://github.com/mubarak-j/freelens-kyverno-extension/actions/workflows/integration-tests.yaml/badge.svg?branch=main)](https://github.com/mubarak-j/freelens-kyverno-extension/actions/workflows/integration-tests.yaml)

## Overview

This extension for the [Freelens](https://freelens.app) application shows the policies of [Kyverno](https://kyverno.io) in Freelens. It shows the classic policies `ClusterPolicy` and `Policy`, the `kyverno.io` policy exceptions and the image validating policies, in lists and details panels. The root entry "Kyverno" of the cluster sidebar opens an overview of the compliance, and its children open the lists. The extension only reads from the cluster.

It also shows the policy reports, and the results of a workload in a "Policy" section of its details panel. The page "Blocked Requests" lists the recent requests that Kyverno denied.

![The overview: the compliance rate and the counts of each result, the policies and the namespaces with the most failures first, and the recent blocked requests, dark theme](docs/screenshots/overview-dark.png)

![The Blocked Requests list: three requests that a cluster-scoped policy denied in three namespaces, with the policy, the rule, the message and the time, dark theme](docs/screenshots/blocked-requests-dark.png)

![The Cluster Policies list: the action, the flags, the rule count, the state and the message of each policy, one of them not ready, dark theme](docs/screenshots/cluster-policies-dark.png)

![The Policies list in all namespaces, with the namespace of each policy, dark theme](docs/screenshots/policies-dark.png)

![The details of an image verification policy: its state, settings, rules and generated rules, dark theme](docs/screenshots/cluster-policy-details-dark.png)

## Requirements

- Freelens 2.2.0 or a later 2.x release
- Kyverno 1.19 or 1.20 on the cluster. The extension is tested with Kyverno 1.19.2 and 1.20.0.

## Supported APIs

| Kind                              | API version               | Page                                |
| --------------------------------- | ------------------------- | ----------------------------------- |
| `ClusterPolicy`                   | `kyverno.io/v1`           | Kyverno > Cluster Policies          |
| `Policy`                          | `kyverno.io/v1`           | Kyverno > Policies                  |
| `PolicyException`                 | `kyverno.io/v2`           | Kyverno > Policy Exceptions         |
| `ImageValidatingPolicy`           | `policies.kyverno.io/v1`  | Kyverno > Image Validating Policies |
| `NamespacedImageValidatingPolicy` | `policies.kyverno.io/v1`  | Kyverno > Image Validating Policies |
| `ClusterPolicyReport`             | `wgpolicyk8s.io/v1alpha2` | Kyverno > Policy Reports            |
| `PolicyReport`                    | `wgpolicyk8s.io/v1alpha2` | Kyverno > Policy Reports            |

While the extension is enabled, these kinds are not in the Custom Resources tree of the sidebar. The extension lists them under "Kyverno".

## Permissions

The extension writes nothing to the cluster. To read the views, a user needs these permissions:

| View                      | Permission                                                                                                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cluster Policies          | `get`, `list` and `watch` on `clusterpolicies.kyverno.io` at the cluster scope                                                                                                             |
| Policies                  | `get`, `list` and `watch` on `policies.kyverno.io` in each namespace it shows                                                                                                              |
| Policy Exceptions         | `get`, `list` and `watch` on `policyexceptions.kyverno.io` in each namespace it shows                                                                                                      |
| Image Validating Policies | `get`, `list` and `watch` on `imagevalidatingpolicies.policies.kyverno.io` at the cluster scope, and on `namespacedimagevalidatingpolicies.policies.kyverno.io` in each namespace it shows |
| Policy Reports            | `get`, `list` and `watch` on `clusterpolicyreports.wgpolicyk8s.io` at the cluster scope, and on `policyreports.wgpolicyk8s.io` in each namespace it shows                                  |
| Policy section            | `list` on `policyreports.wgpolicyk8s.io` in the namespace of the resource                                                                                                                  |
| Overview                  | The permissions of Policy Reports and Blocked Requests, and `list` and `watch` on `pods`, `replicasets.apps` and `jobs.batch`                                                              |
| Blocked Requests          | `get`, `list` and `watch` on `events` in each namespace it shows, and the permissions of Image Validating Policies to leave out the requests that were not denied                          |

The Policy Reports page also sends one list request for `reports.openreports.io` and one for `clusterreports.openreports.io`. If either one is denied, the page shows no notice about them.

The view role of the Kyverno chart grants no read on `policyexceptions.kyverno.io`. So most users see a refusal on the Policy Exceptions page.

If a permission is missing, the page names the permission and shows no empty list. If a user can read the policies of some namespaces only, the page shows those policies and names the other namespaces. If a page lists two kinds and the user can read one, it lists that kind and names the other. The extension never reads Secrets, and never reads the metrics or other endpoints of Kyverno.

## Install

Open Freelens and go to Extensions (`ctrl`+`shift`+`E` or `cmd`+`shift`+`E`). The field at the top takes a package name, the URL of a tarball, or the path to a tarball or a directory.

### From the registry

Enter `@mubarak-j/freelens-kyverno-extension` and press Install.

You can also open this URL in the browser to install the extension directly:

[freelens://app/extensions/install/%40mubarak-j%2Ffreelens-kyverno-extension](freelens://app/extensions/install/%40mubarak-j%2Ffreelens-kyverno-extension)

### From a release tarball

Each [release](https://github.com/mubarak-j/freelens-kyverno-extension/releases) has the extension as `mubarak-j-freelens-kyverno-extension-<version>.tgz`. Its checksum is in `mubarak-j-freelens-kyverno-extension-<version>.tgz.sha256`. Use a release whose major version matches your Freelens version.

- Enter the URL of the `.tgz` asset and press Install. Freelens downloads the `.tgz.sha256` next to it and checks the tarball against it.
- Or download both files into one directory and enter the path to the `.tgz`. You can also drop the `.tgz` on the Freelens window. Freelens checks it against the `.tgz.sha256` next to it.

### From a directory

Build the extension (see below). Then enter the path to your checkout, the directory with `package.json`, and press Install. Freelens runs the extension from the files in `dist/` of that directory, and lists it as unverified. Use this install to work on the extension: see [Development loop](#development-loop).

## Getting started

1. Install the extension, and open a cluster that runs Kyverno.
2. In the cluster sidebar, click "Kyverno". The overview opens.
3. Under "Kyverno", click "Cluster Policies". Click the tab "Policies" to list the policies of the namespaces that the namespace filter selects.
4. Click a policy to open its details.

If the cluster does not have the Kyverno definitions, the page says so.

## Features

### Overview

The root entry "Kyverno" opens the overview. It shows the compliance of the namespaces that the namespace filter selects, and of the cluster-scoped resources:

- The compliance rate, and the number of results for each value: pass, fail, warn, error and skip.
- The number of resources with at least one `fail` or `warn` result.
- A table of the policies and a table of the namespaces, each with its rate and counts, the most failures first.
- The five most recent blocked requests, with a link to the page Blocked Requests.

The compliance rate is pass / (pass + fail + warn). Warn counts as a failure, because the rule failed. Error and skip results are counted apart. With no counted result, the rate shows "No data". The page explains the formula in one line.

With autogen, a Pod, its ReplicaSet and its Deployment carry the same results. So the overview leaves out the results of a resource that a controller owns. It reads the owners of Pods, ReplicaSets and Jobs.

### Cluster Policies and Policies

Each list shows one policy per row:

| Column     | Content                                                                                                           |
| ---------- | ----------------------------------------------------------------------------------------------------------------- |
| Name       | The name of the policy                                                                                            |
| Namespace  | The namespace of the policy, on the Policies page only                                                            |
| Action     | `Enforce`, `Audit` or `Mixed`, over the `validate` rules. If the policy has no `validate` rule, the cell is `N/A` |
| Background | `Yes` or `No`                                                                                                     |
| Admission  | `Yes` or `No`                                                                                                     |
| Rules      | The number of rules                                                                                               |
| State      | The state of the policy, with a colored mark                                                                      |
| Message    | The message of the `Ready` condition                                                                              |
| Age        | The age of the policy                                                                                             |

The State column shows one of four states:

- `Ready`: the policy has the condition `Ready=True`.
- `Not ready`: the policy has the condition `Ready=False`.
- `Not enforced`: the cluster runs Kyverno 1.20 or later, which does not run classic policies.
- `Unknown`: the policy has no `Ready` condition, or a value that the extension does not know.

The extension finds Kyverno 1.20 from the policies themselves. Kyverno 1.20 marks each classic policy with the reason `Unsupported`.

### Details

The details panel of a policy adds a section "Kyverno" below the details of Freelens. The section shows:

- The state and the message of the policy.
- The API version, with a label that marks it as deprecated.
- The action, its overrides per namespace, background and admission.
- The rules: the name, the type, the action and the kinds of each rule. For an image verification rule, the action of each entry shows.
- The generated rules that Kyverno lists in the status of the policy.

### Policy Exceptions

The Policy Exceptions page lists the `PolicyException` kind of `kyverno.io`. Its header names the group, because `policies.kyverno.io` has a kind of the same name. Each row shows the name, the namespace, the excepted policies, the matched kinds, background and the age. An excepted policy is `NAME` for a `ClusterPolicy` and `NAMESPACE/NAME` for a `Policy`.

The details panel shows:

- The API version, with a label that marks it as deprecated.
- Background, and the number of conditions if the exception has any.
- The exceptions: the policy, its kind and the rule name patterns.
- The match: the kinds, namespaces and names of each `any` or `all` filter.
- The Pod Security controls, if the exception has any.

### Image Validating Policies

The page Image Validating Policies lists both image kinds of `policies.kyverno.io` in one table. The cluster-scoped `ImageValidatingPolicy` objects come first, with the label `Cluster` in the Namespace column. The namespaced `NamespacedImageValidatingPolicy` objects follow, with their namespace. Each row also shows the validation actions, background, admission, the number of validations, the state, the message and the age.

A cluster-scoped policy applies in every namespace. So if you select namespaces in the filter, the page still shows every cluster-scoped policy, and only the namespaced policies of those namespaces.

If you can read only one of the two kinds, the page lists that kind. A line above the list names the other kind and the permission it takes.

The State column shows one of three states:

- `Ready`: the status says `ready: true`. If admission is on, the condition `WebhookConfigured` must also be present.
- `Not ready`: the status says `ready: false`.
- `Unknown`: the status has no `ready` value, or admission is on without the condition `WebhookConfigured`.

The details panel shows the state, the message, the API version, the actions, the failure policy, background, admission, the image references and the kinds that Kyverno generated configurations for. It also shows the conditions, the attestors by name and type, and the validations. The keys and certificates of the attestors stay hidden.

### Policy Reports

Kyverno writes one report for each resource that a policy matched. The report has the UID of its resource as its name. The page Policy Reports lists both report kinds of `wgpolicyk8s.io` in one table. The `ClusterPolicyReport` objects come first, with the label `Cluster` in the Namespace column. These are the reports of cluster-scoped resources, such as namespaces. The `PolicyReport` objects follow, with their namespace.

Each row shows the kind of the resource, a link to the resource, and the number of results for each value: pass, fail, warn, error and skip. It also shows the age of the report.

The details panel shows the resource, the API version and the summary. It also shows a table of the results. Each result has its value, its policy and the kind of that policy. It also has the rule, the severity, the message and the time.

The value of a result has a colored mark:

- `Pass`: the resource meets the policy.
- `Fail`: the resource does not meet the policy.
- `Warn`: the resource does not meet a policy that is not scored.
- `Error`: Kyverno could not evaluate the policy.
- `Skip`: Kyverno did not apply the policy, for example because of a policy exception.
- `Unknown`: the value is missing or outside this set.

A result does not say whether its policy audits or enforces. If a policy blocked a request, the resource does not exist, so it has no report.

Kyverno can write its reports in the `openreports.io` group in place of `wgpolicyk8s.io`. If the cluster holds such a report, the page shows a notice above the list.

### Policy section

The details panels of a Pod, Deployment, StatefulSet, DaemonSet, ReplicaSet, Job and CronJob get a section "Policy". It shows the report of that resource: a link to the report, the summary and the table of results. If Kyverno writes autogen rules, a Deployment, its ReplicaSet and its Pods each have their own report.

If no policy reported a result for the resource, the section says so. If you cannot list the reports in the namespace, the section names the permission. If the cluster does not serve the reports, the section is hidden.

### Blocked Requests

If Kyverno denies a request, it records an event on the policy. The page Blocked Requests lists these events. Each row shows the result (`Fail` or `Error`), the resource, its namespace, the policy with a link and its kind, the rule, the message and the time. The newest request comes first. The resource has no link, because the API server did not create it.

Kyverno records the event of a namespaced policy in the namespace of that policy. It records the event of a cluster-scoped policy in the namespace `default`. So, if a namespace filter leaves out `default`, the page leaves out the blocked requests of cluster-scoped policies. A user who cannot read events in `default` never sees them.

## Limits

- The extension shows only the classic policies, `ClusterPolicy` and `Policy` of `kyverno.io/v1`. Kyverno marks this API as deprecated.
- Kyverno 1.20 and later do not enforce classic policies, and reject new or changed ones. On such a cluster, every classic policy shows `Not enforced`.
- Kyverno 1.20 and later do not apply `kyverno.io` policy exceptions, and reject new or changed ones.
- The extension does not show the conditions of a policy exception, only their number.
- The extension does not show the reports of the `openreports.io` group, the `policies.kyverno.io` exceptions or the other `policies.kyverno.io` policy kinds yet.
- On Kyverno 1.20 and later, the reports hold no results of classic policies.
- The overview finds the controller owner of Pods, ReplicaSets and Jobs only. If you cannot list one of these kinds, the overview counts its objects as top-level resources.
- The overview loads every report, Pod, ReplicaSet and Job of the selected namespaces. Its speed on a large cluster was not measured yet.
- Kubernetes keeps events for one hour by default, so the page Blocked Requests shows recent requests only.
- If a request matches a policy with the action `Deny`, Kyverno marks every failing policy of that request as blocked, including an `Audit` policy. This holds even when the `Deny` policy passes and the API server admits the request. The page leaves out such an event if its policy is an image validating policy without the action `Deny`. It keeps the event if you cannot read that policy, or if the policy is a `ValidatingPolicy`, which the extension does not read yet.
- The Policy section reads the report when the details panel opens. To see later results, open the panel again.
- The extension does not change policies. Use your own tools to create, edit or delete them.

## Build from the source

### Prerequisites

Use [NVM](https://github.com/nvm-sh/nvm), [mise-en-place](https://mise.jdx.dev/), or [windows-nvm](https://github.com/coreybutler/nvm-windows) to install the Node.js version in `.nvmrc`.

From the root of this repository:

```sh
nvm install
# or
mise install
# or
winget install CoreyButler.NVMforWindows
nvm install "$(cat .nvmrc)"
nvm use "$(cat .nvmrc)"
```

Install pnpm. If you ran `mise install` above, pnpm is already installed. Otherwise use any other installer:

```sh
curl -fsSL https://get.pnpm.io/install.sh | sh -
# or
brew install pnpm
# or
winget install pnpm.pnpm
# or
npm install -g pnpm
```

Any recent pnpm works. In this repository, pnpm switches itself to the version of `packageManager` in `package.json`.

### Build extension

```sh
pnpm install
pnpm build
```

The extension is built into `dist/`. To pack it into a tarball:

```sh
pnpm pack
```

One script bumps the prerelease version, then builds and packs the extension for testing:

```sh
pnpm pack:dev
```

The tarball is placed in the current directory. Install it as described in [From a release tarball](#from-a-release-tarball).

### Development loop

Install the extension from your checkout once, as described in [From a directory](#from-a-directory). Then run:

```sh
pnpm dev
```

It rebuilds the extension whenever a source file changes. After each rebuild, Freelens reloads the extension, without a restart and without packing. Stop it with `ctrl`+`C`.

Neither `pnpm build` nor `pnpm dev` type-checks. Run `pnpm type:check` for that. If you change `main` or `renderer` in `package.json`, restart Freelens once.

To check the extension in Freelens with an AI agent, see "Checking the Extension in Freelens Dev" in [AGENTS.md](AGENTS.md).

### Check the code

```sh
pnpm type:check
pnpm test:unit
pnpm lint:check
pnpm knip:check
```

For the formats that Biome does not cover, also run:

```sh
pnpm trunk:check
```

### Test environment

The scripts in `scripts/e2e/` build two disposable [kind](https://kind.sigs.k8s.io/) clusters, each with kubeconfigs of its own in `.e2e/`. `kyverno-definitions` holds the Kyverno CRDs and no controller, and the integration tests of the views run there. `kyverno` runs Kyverno itself. Both have a restricted user that can read the namespaces `team-a` and `team-b` only. The scripts never change your kubeconfig or its current context. They need Docker and [mise](https://mise.jdx.dev/), which installs the pinned versions of kind, kubectl and Helm.

```sh
pnpm e2e:cluster:up:definitions    # kyverno-definitions: the Kyverno CRDs, in about a minute
pnpm e2e:cluster:up                # kyverno: Kyverno 1.19.2, the objects of examples/environment, then Kyverno 1.20.0
pnpm e2e:cluster:up --no-upgrade   # The same, staying on Kyverno 1.19.2
pnpm e2e:cluster:down              # Delete kyverno, and nothing else
pnpm e2e:cluster:down --definitions  # Delete kyverno-definitions, and nothing else
```

To read a cluster, name its kubeconfig and context: `kubectl --kubeconfig .e2e/kubeconfig --context kind-kyverno get clusterpolicies`. The restricted user has `.e2e/<cluster>-restricted.kubeconfig`, with the context `kind-<cluster>-restricted`. Its token lasts 24 hours, and each run of the up script writes a new one.

### Integration tests

The integration tests drive Freelens dev, started from a [freelensapp/freelens](https://github.com/freelensapp/freelens) checkout. In the Freelens checkout:

```sh
pnpm dev
```

Then, in the extension repository:

```sh
pnpm build
pnpm test:integration
```

The tests install the checkout in place. They replace any other installation of the extension in Freelens dev. If Freelens dev does not answer, or the test cluster is not running, the tests are skipped.

Before the first run, create the test cluster with `pnpm e2e:cluster:up:definitions`. Then add both of its kubeconfigs in Preferences > Kubernetes > Kubeconfig Syncs of Freelens dev: `.e2e/kyverno-definitions.kubeconfig` and `.e2e/kyverno-definitions-restricted.kubeconfig`. Freelens dev lists no cluster until then. The tests set the accessible namespaces of the restricted cluster in its settings, in the profile of Freelens dev.

Optional variables:

- `TEST_KIND_CLUSTER_NAME`: the test cluster, `kyverno-definitions` by default, or `kyverno`. It is used through the context `kind-<name>`.
- `TEST_KUBECONFIG`: the kubeconfig of that cluster, the one in `.e2e/` by default.
- `FREELENS_CDP_URL`: the CDP endpoint of Freelens dev, `http://127.0.0.1:9223` by default.
- `FREELENS_MAIN_LOG`: a log of the main process to check for errors, such as its `lens.log`. Without it, only the errors of the renderer are checked.

## Trademarks

Kyverno is a trademark of The Linux Foundation. This extension is not affiliated with or endorsed by the Kyverno project or The Linux Foundation.

## License

Copyright (c) 2026 Mubarak Jama.

Copyright (c) 2025-2026 Freelens Authors.

[MIT License](https://opensource.org/licenses/MIT)
