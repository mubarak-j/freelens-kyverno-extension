# Freelens extension for Kyverno

The npm package is `@mubarak-j/freelens-kyverno-extension`.

[![Home](https://img.shields.io/badge/Home-freelens.app-02a7a0)](https://freelens.app)
[![Release](https://img.shields.io/github/v/release/mubarak-j/freelens-kyverno-extension?display_name=tag&sort=semver)](https://github.com/mubarak-j/freelens-kyverno-extension)
[![npm](https://img.shields.io/npm/v/@mubarak-j/freelens-kyverno-extension.svg)](https://www.npmjs.com/package/@mubarak-j/freelens-kyverno-extension)
[![Integration tests](https://github.com/mubarak-j/freelens-kyverno-extension/actions/workflows/integration-tests.yaml/badge.svg?branch=main)](https://github.com/mubarak-j/freelens-kyverno-extension/actions/workflows/integration-tests.yaml)

## Overview

This extension for the [Freelens](https://freelens.app) application will show Kyverno policies, reports and compliance in Freelens.

The extension is in early development. It has no features yet.

## Requirements

- Freelens >= 2.1.0
- Kyverno 1.19 or 1.20 on the cluster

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

The scripts in `scripts/e2e/` build a disposable [kind](https://kind.sigs.k8s.io/) cluster named `kyverno`, with a kubeconfig of its own in `.e2e/kubeconfig`. They never change your kubeconfig or its current context. They need Docker and [mise](https://mise.jdx.dev/), which installs the pinned versions of kind, kubectl and Helm.

```sh
pnpm e2e:cluster:up                # Kyverno 1.19.2, the objects of examples/environment, then Kyverno 1.20.0
pnpm e2e:cluster:up --no-upgrade   # The same, staying on Kyverno 1.19.2
pnpm e2e:cluster:down              # Delete that cluster, and nothing else
```

To read the cluster, name its kubeconfig and context: `kubectl --kubeconfig .e2e/kubeconfig --context kind-kyverno get clusterpolicies`.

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

The tests install the checkout in place. They replace any other installation of the extension in Freelens dev. The current test only installs the extension and needs no cluster. If Freelens dev does not answer, the tests are skipped.

If a later session uses a [kind](https://kind.sigs.k8s.io/) cluster, add its kubeconfig in Preferences > Kubernetes > Kubeconfig Syncs. Freelens dev lists no cluster until then. For example:

```sh
kubectl config view --minify --flatten --context kind-kind > ~/kind-kind.kubeconfig
```

Optional variables:

- `TEST_KIND_CLUSTER_NAME`: the kind cluster, `kind` by default, used through the context `kind-<name>`.
- `FREELENS_CDP_URL`: the CDP endpoint of Freelens dev, `http://127.0.0.1:9223` by default.
- `FREELENS_MAIN_LOG`: a log of the main process to check for errors, such as its `lens.log`. Without it, only the errors of the renderer are checked.

## Trademarks

Kyverno is a trademark of The Linux Foundation. This extension is not affiliated with or endorsed by the Kyverno project or The Linux Foundation.

## License

Copyright (c) 2026 Mubarak Jama.

[MIT License](https://opensource.org/licenses/MIT)
