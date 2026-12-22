# SPEC-0004: The first prerelease, and trusted publishing

- **Status:** Draft
- **Milestone:** `M1` (see [ROADMAP.md](../development/ROADMAP.md))
- **Reviewed project:** not relevant. The prerelease ships the views of SPEC-0002, and this spec reads no behavior of Kyverno beyond that spec.
- **Freelens:** `v2.2.0` (commit `29ebe74`)
- **Dependencies:** [SPEC-0002](SPEC-0002-classic-policies.md), the views that the prerelease ships, and [SPEC-0003](SPEC-0003-test-environment.md), the test environment
- **Approval:** Pending

## Goal

A user installs `@mubarak-j/freelens-kyverno-extension@next` from npm, or a tarball with its checksum from a GitHub release. Every later version goes out through trusted publishing, with its provenance, and no npm token stays in the repository.

## Why now

The roadmap plans `0.1.0` as the first release, with the whole of M1. In January 2027, npm stops direct publishing with a granular access token ([About access tokens](https://docs.npmjs.com/about-access-tokens), read on 2026-12-22). npm documents trusted publishing only for a package that exists. Its setup starts on the page of the package on npmjs.com ([Trusted publishing](https://docs.npmjs.com/trusted-publishers/), read on 2026-12-22).

So the package has to exist before January 2027, or its first version needs a manual publish or a staged publish. The maintainer chose a prerelease before January 2027, which creates the package through the release workflow of the template. `0.1.0` stays the release of M1.

## Facts read for this spec

- **N1.** In January 2027, npm removes direct publishing of new versions with a granular access token. A token with "Read and write (stage only)" still runs `npm stage publish` ([About access tokens](https://docs.npmjs.com/about-access-tokens)).
- **N2.** A trusted publisher configuration names the repository, the workflow file and, optionally, the environment. Its first publish has to succeed within 2 days, or it expires ([Trusted publishing](https://docs.npmjs.com/trusted-publishers/)).
- **N3.** A configuration created after 2026-09-03 allows `npm stage publish`. Direct publishing with `npm publish` is a separate choice of the configuration ([Trusted publishing](https://docs.npmjs.com/trusted-publishers/)).
- **N4.** `npm stage publish` needs npm 11.15.0 or later. A maintainer approves each staged version with 2FA. If the package does not exist, staging publishes a public placeholder `0.0.0-stage` ([Staged publishing](https://docs.npmjs.com/staged-publishing)).
- **N5.** `release.yaml` publishes with `pnpm publish`. If the secret `NPM_TOKEN` exists, the workflow uses it. Otherwise it publishes through trusted publishing with provenance. A version with a hyphen goes to the npm tag `next`, and its GitHub release is a prerelease. The release has the tarball, two SBOMs and a `.sha256` for each file, with build provenance attested for each.
- **N6.** `npm-version.yaml` takes a manual version. `tag.yaml` tags the merge of an "Automated npm version" pull request. It skips a version `X.Y.Z-0` and dispatches `release.yaml` on the tag.
- **N7.** The package is not on npm, and the repository has no environment `publishing`. Its only environment is `automated`.

## Scope

Included:

- `0.1.0-1` on the npm tag `next`, with its GitHub prerelease, published with a temporary token.
- Trusted publishing for the package, the repository, `release.yaml` and the environment `publishing`. Then the token is removed and revoked.
- `0.1.0-2`, the first publish of the configuration within its 2 days, with provenance.
- The checks of the kit before and after each publication ([release.md](https://github.com/freelensapp/freelens-extension-kit/blob/v0.1.9/docs/release.md)), as far as a prerelease needs them.
- The README and the roadmap for the prerelease.

Excluded:

- `0.1.0` on `latest`. It stays the release of M1, with the features of the roadmap.
- The listing in the marketplace of Freelens. It waits for `0.1.0` (D2).
- The screenshots and the video of the README. The kit asks for them in a release, and they come with `0.1.0`.
- Any change of the views.

## Design

### The steps

Only the maintainer does steps 1, 4 and 6, because they need the npm account and the administration of the repository. The workflows do steps 2, 3 and 5. The agent prepares the pull requests and reads the results.

1. The maintainer creates the environment `publishing` without a required reviewer, as the template has it. The maintainer creates a granular token with read and write access to the scope `@mubarak-j` and an expiry of 7 days. The maintainer adds it as the secret `NPM_TOKEN` of `publishing`.
2. `npm-version.yaml` runs with the manual version `0.1.0-1`. The maintainer merges its pull request.
3. `tag.yaml` tags `v0.1.0-1`, and `release.yaml` publishes it with the token. The version has no provenance, because a token published it.
4. The maintainer adds a trusted publisher on npmjs.com: GitHub Actions, the repository `mubarak-j/freelens-kyverno-extension`, the workflow `release.yaml` and the environment `publishing`. It allows `npm stage publish` and direct `npm publish` (D1). Then the maintainer deletes the secret `NPM_TOKEN` and revokes the token.
5. Within 2 days, `npm-version.yaml` runs with `0.1.0-2`, and `release.yaml` publishes it through trusted publishing.
6. The maintainer sets the package to require 2FA and to refuse tokens for publishing.

### The checks

Before `0.1.0-1`:

- SPEC-0002 is Verified, and CI on `main` passed on both tiers.
- The tarball of `pnpm pack:dev` installs in the official Freelens 2.2.0, from the Extensions page, as a user installs it. Its views work on the test cluster `kyverno`, which runs Kyverno 1.20.0.
- The README is true for the prerelease.

After each publication (`docs/release.md` of the kit, "After a release"):

- `npm view @mubarak-j/freelens-kyverno-extension dist-tags` shows the version under `next`. If npm also sets `latest` to it, the result is recorded, because Freelens installs `latest` by name.
- The tarball on npm is, byte for byte, the tarball of the GitHub release, and its SHA-256 is the one in its `.sha256`.
- The command `gh attestation verify` passes for each asset of the GitHub release.
- For `0.1.0-2`, `npm view` shows its provenance.
- `@mubarak-j/freelens-kyverno-extension@next` installs by name in the official Freelens 2.2.0 and works there.

### Documents

- `README.md`, "From the registry": until `0.1.0`, the name with `@next` installs the prerelease. The Overview says that the extension is a prerelease.
- `ROADMAP.md`: a change of scope for the prerelease, a row for this spec in M1, and the item "Before the first release" answered.

### Safety

No step reads or writes a cluster beyond the test clusters of SPEC-0003. The token exists only as a secret of the environment `publishing`. Nobody prints it, commits it or keeps it after step 4. Nothing is published from a workstation.

## Decisions for approval

- **D1.** The trusted publisher allows direct `npm publish`, so `release.yaml` stays the template's. With `npm stage publish` alone, the workflow needs `npm stage publish` in place of `pnpm publish`. The maintainer then approves each version with 2FA.
- **D2.** The marketplace listing waits for `0.1.0`. An entry offers the newest version for the range of Freelens, so a listed prerelease becomes what every user of the marketplace installs.
- **D3.** `0.1.0-1` and `0.1.0-2` carry the same code. `0.1.0-2` only completes the first publish of trusted publishing and adds provenance.

## Tests

The spec adds no code, so it adds no automated test. The manual checks are the lists under "The checks". Each result is recorded below with its date, the role and the outcome.

## Notes and deviations

None yet.
