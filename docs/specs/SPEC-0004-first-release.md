# SPEC-0004: The first release, trusted publishing and the marketplace entry

- **Status:** Verified
- **Milestone:** `M1` (see [ROADMAP.md](../development/ROADMAP.md))
- **Reviewed project:** not relevant. The release ships the views of SPEC-0002, and this spec reads no behavior of Kyverno beyond that spec.
- **Freelens:** `v2.2.0` (commit `29ebe74`)
- **Dependencies:** [SPEC-0002](SPEC-0002-classic-policies.md), the views that the release ships, and [SPEC-0003](SPEC-0003-test-environment.md), the test environment
- **Approval:** the maintainer, 2026-12-22, the spec as drafted, with D1 to D3

## Goal

A user installs `@mubarak-j/freelens-kyverno-extension` by name in Freelens 2.2, from npm or from the marketplace of Freelens. The user gets the lists and details of `ClusterPolicy` and `Policy`. Every version after the first goes out through trusted publishing, with its provenance, and no npm token stays in the repository.

## Why now

In January 2027, npm removes direct publishing with a granular access token ([About access tokens](https://docs.npmjs.com/about-access-tokens), read on 2026-12-22). npm documents trusted publishing only for a package that exists. Its setup starts on the page of the package on npmjs.com ([Trusted publishing](https://docs.npmjs.com/trusted-publishers/), read on 2026-12-22).

So the maintainer chose to ship `0.1.0` before January 2027, with the views of SPEC-0002 alone. The release workflow of the template publishes it with a temporary token. The other features of M1 follow in later `0.x` releases (roadmap, "Changes of scope").

## Facts read for this spec

- **N1.** In January 2027, npm removes direct publishing of new versions with a granular access token. A token with "Read and write (stage only)" still runs `npm stage publish` ([About access tokens](https://docs.npmjs.com/about-access-tokens)).
- **N2.** A trusted publisher configuration names the repository, the workflow file and, optionally, the environment. Its first publish has to succeed within 2 days, or it expires ([Trusted publishing](https://docs.npmjs.com/trusted-publishers/)).
- **N3.** A configuration created after 2026-09-03 allows `npm stage publish`. Direct publishing with `npm publish` is a separate choice of the configuration ([Trusted publishing](https://docs.npmjs.com/trusted-publishers/)).
- **N4.** `npm stage publish` needs npm 11.15.0 or later, and a maintainer approves each staged version with 2FA ([Staged publishing](https://docs.npmjs.com/staged-publishing)).
- **N5.** `release.yaml` publishes with `pnpm publish`. If the secret `NPM_TOKEN` exists, the workflow uses it. Otherwise it publishes through trusted publishing with provenance. A version without a hyphen goes to the npm tag `latest`. The GitHub release has the tarball, two SBOMs and a `.sha256` for each file, with build provenance attested for each.
- **N6.** `npm-version.yaml` takes a manual version or a bump. `tag.yaml` tags the merge of an "Automated npm version" pull request and dispatches `release.yaml` on the tag.
- **N7.** The package is not on npm, and the repository has no environment `publishing`. `package.json` has the version `0.1.0` and `engines.freelens` `^2.2.0`.
- **N8.** The marketplace of Freelens 2.2 reads `extensions.json` of `freelensapp/freelens-marketplace`, branch `v1`. An entry is a pull request with `extensions/<name>/extension.yaml`, for a package that is already published. Its CI checks the `sha256` of each version, its provenance, its name, its version and its `engines.freelens` ([docs/extensions.md](https://github.com/freelensapp/freelens-marketplace/blob/v1/docs/extensions.md)).

## Scope

Included:

- The README of a public package, with the sections of the kit ([readme.md](https://github.com/freelensapp/freelens-extension-kit/blob/v0.1.9/docs/readme.md)).
- `0.1.0` on the npm tag `latest`, with its GitHub release, published with a temporary token.
- Trusted publishing for the package, the repository, `release.yaml` and the environment `publishing`. Then the token is removed and revoked.
- `0.1.1`, a patch that completes the first publish of the configuration within its 2 days and carries provenance. It fixes the header "Background" of the Policies list, which is cut to "Backgrounc".
- The checks of the kit before and after each publication ([release.md](https://github.com/freelensapp/freelens-extension-kit/blob/v0.1.9/docs/release.md)).
- The marketplace entry for `0.1.1`, with `tier: community`.

Excluded:

- The other features of M1. Each one comes in a later `0.x` release with its own spec.
- A video in the README.
- Any change of the views beyond the header of `0.1.1`.

## Design

### The README

The README gets the sections of the kit that it lacks, in the order of the kit: Permissions, Getting started, Features and Limits. Each section is true for `0.1.0`:

- Permissions: `get`, `list` and `watch` on `clusterpolicies.kyverno.io` and `policies.kyverno.io`, and the states a missing permission shows. The extension writes nothing.
- Getting started: the root entry "Kyverno" of the cluster sidebar, and what each page shows.
- Limits: only `kyverno.io/v1` `ClusterPolicy` and `Policy`. Kyverno 1.20 and later do not enforce these kinds, so on 1.20 every one of them shows `Not enforced`. Reports, exceptions and the other policy kinds come in later releases.
- Three screenshots in `docs/screenshots/`: the Cluster Policies list, the Policies list and the details of a policy. They are taken in the official Freelens 2.2.0, in its default dark theme, in a window of 1440 by 900 at twice the pixel density. They show synthetic objects with realistic names only. A real environment is never photographed.

### The steps

Only the maintainer does steps 1, 4 and 6, because they need the npm account and the administration of the repository. The workflows publish. The agent prepares the pull requests and reads the results.

1. The maintainer creates the environment `publishing` without a required reviewer, as the template has it. The maintainer creates a granular token with read and write access to the scope `@mubarak-j` and an expiry of 7 days. The maintainer adds it as the secret `NPM_TOKEN` of `publishing`.
2. `npm-version.yaml` runs with the manual version `0.1.0`. The maintainer merges its pull request.
3. `tag.yaml` tags `v0.1.0`, and `release.yaml` publishes it with the token. The version has no provenance, because a token published it.
4. The maintainer adds a trusted publisher on npmjs.com: GitHub Actions, the repository `mubarak-j/freelens-kyverno-extension`, the workflow `release.yaml` and the environment `publishing`. It allows `npm stage publish` and direct `npm publish` (D1). Then the maintainer deletes the secret `NPM_TOKEN` and revokes the token.
5. Within 2 days, the fix of the header merges, `npm-version.yaml` runs with `0.1.1`, and `release.yaml` publishes it through trusted publishing.
6. The maintainer sets the package to require 2FA and to refuse tokens for publishing.
7. On the maintainer's go, the agent opens the pull request of the marketplace entry for `0.1.1` in `freelensapp/freelens-marketplace` (D2).

### The checks

Before `0.1.0`:

- SPEC-0002 is Verified, and CI on `main` passed on both tiers.
- The tarball of `pnpm pack:dev` installs in the official Freelens 2.2.0 from the Extensions page, as a user installs it. Its views work on the test cluster `kyverno`, which runs Kyverno 1.20.0.
- The README is true for `0.1.0`.

After each publication (`docs/release.md` of the kit, "After a release"):

- The command `npm view @mubarak-j/freelens-kyverno-extension dist-tags` shows the new version under `latest`.
- The tarball on npm is, byte for byte, the tarball of the GitHub release, and its SHA-256 is the one in its `.sha256`.
- The command `gh attestation verify` passes for each asset of the GitHub release.
- For `0.1.1`, `npm view` shows its provenance.
- The package installs by name in the official Freelens 2.2.0 and works there.
- The notes of the GitHub release say what changed for the user.

### The marketplace entry

`extensions/kyverno/extension.yaml` follows the manifests of the other community entries. Its `summary` and `description` describe what `0.1.1` does, factually, and say that the extension is not a product of Kyverno. `versions` has one item: `0.1.1`, `freelens: ^2.2.0`, its `sha256`, and `provenance: true`. The icon is a square PNG of the icon of the extension, at least 128 by 128 pixels and at most 64 KiB. After the merge, Renovate of the marketplace proposes each later version from npm.

### Safety

No step reads or writes a cluster beyond the test clusters of SPEC-0003. The token exists only as a secret of the environment `publishing`. Nobody prints it, commits it or keeps it after step 4. Nothing is published from a workstation.

## Decisions for approval

- **D1.** The trusted publisher allows direct `npm publish`, so `release.yaml` stays the template's. With `npm stage publish` alone, the workflow needs `npm stage publish` in place of `pnpm publish`. The maintainer then approves each version with 2FA.
- **D2.** The marketplace entry starts with `0.1.1`, the first version with provenance.
- **D3.** `0.1.1` carries only the fix of the header, so that the first trusted publication comes within 2 days of step 4.

## Tests

- In Freelens, `integration/__tests__/classic-policies.tests.ts`, for `0.1.1`: the session reads the box of each header cell of both lists. If a title is wider than its cell, the check fails.
- The other checks are manual, as listed under "The checks". Each result is recorded below with its date, the role and the outcome.

## Notes and deviations

- 2026-12-22, decision of the agent: the tarball of the check comes from `pnpm pack`, not from `pnpm pack:dev`. `pack:dev` bumps the version to a prerelease, and the check needs the version `0.1.0`.
- 2026-12-22, check before `0.1.0`, by the agent. The official Freelens 2.2.0 ran with a fresh profile that lists the test cluster `kyverno` alone. The tarball of `0.1.0`, with its `.sha256` beside it, installed from the Extensions page as Enabled. On Kyverno 1.20.0, the Policies list showed its policy, and both cluster policies showed `Not enforced`. The details showed the rules table and the generated rules. Neither process logged an error.
- 2026-12-22, decision of the agent: `package.json` had the version `0.1.0` before any release, and `pnpm version` refuses a version that does not change. So a pull request first sets `0.1.0-0`, which marks the version in development and which `tag.yaml` never tags. Then `npm-version.yaml` bumps it to `0.1.0` in step 2.
- 2026-12-22, decision of the agent: the README screenshots come from the definitions tier, with a demo set of synthetic policies that only the screenshot script applies. No controller runs there, so the script writes each status, and the lists show `Ready`, `Not ready` and `Unknown` together. The app reads a copy of the kubeconfig whose context is named `eu-west-1`. The tarball of `0.1.0` installed in that profile as well, and neither process logged an error.
- 2026-12-22, `0.1.0`, steps 1 to 3. The agent created the environment `publishing`, and the maintainer added the secret `NPM_TOKEN`. The maintainer merged the pull request of the version (#21), `tag.yaml` tagged `v0.1.0`, and `release.yaml` published it with the token.
- 2026-12-22, a fact not read before: the first publish of the package created a public placeholder `0.0.0-stage` at 22:52:10 UTC, under `latest`. `0.1.0` replaced it under `latest` at 22:54:16 UTC without an approval. The placeholder stays in the list of versions.
- 2026-12-22, checks after `0.1.0`, by the agent. `latest` is `0.1.0`. The tarball on npm is, byte for byte, the tarball of the GitHub release, and its SHA-256 is the one in its `.sha256`. The command `gh attestation verify` passes for the tarball and both SBOMs. npm shows no provenance, as expected for a token. In the official Freelens 2.2.0 with a fresh profile, the name of the package installed `0.1.0` as Enabled, and the views worked without an error. The notes of the GitHub release were empty, so the agent added them with the maintainer's approval.
- 2026-12-22, `0.1.1`: in a window of 1440 by 900, the Policies list cut the header "Background" to 82 of its 90 pixels. In CI, xvfb gives a screen of 1280 pixels, and the titles "Namespace" and "Rules" were cut too. The short columns get minimum widths in `em`, which header and rows share, so the columns stay aligned. The session sets the page to 1280 by 900 and checks that no header title of either list is cut. It failed before the fix and passes after it.
- 2026-12-22, `0.1.1`, steps 5 and 6. The fix of the header merged, and `release.yaml` published `0.1.1` through trusted publishing. The maintainer set the package to require 2FA and to refuse tokens.
- 2026-12-22, checks after `0.1.1`, by the agent. `latest` is `0.1.1`. The tarball on npm is, byte for byte, the tarball of the GitHub release, and its SHA-256 is the one in its `.sha256`. The command `gh attestation verify` passes for the tarball and both SBOMs. The command `npm audit signatures` verifies its SLSA v1 provenance. In the official Freelens 2.2.0, the name of the package installed `0.1.1`, and the views worked without an error.
- 2026-12-23, step 7. The marketplace entry merged in freelensapp/freelens-marketplace#52, as commit `460986a`. It lists `0.1.1` with `freelens: ^2.2.0`, the sha256 `0e39020290ded8cd0df2b1cd0a9215b06e50f905757825c64b8700b12726412f` and `provenance: true`.
- 2026-12-23, the review of the marketplace entry left two notes for a later release. First, the details of a policy read the action from `spec.validationFailureAction` alone, so they can differ from the list. Second, `LICENSE` lacks the notice of the template's authors. Separate pull requests fix both.
