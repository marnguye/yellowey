# Release process

## Repository workflow

Use short-lived branches and pull requests into `main`. Require CI check contexts `CI / checks` and `CI / dependency-review`. Review dependency updates normally; Dependabot creates pull requests only and never auto-merges. Keep signing and Homebrew credentials out of CI and test jobs.

Recommended repository settings: require pull requests for `main` with zero required approving reviews for this solo-maintainer project; require the `CI / checks` and `CI / dependency-review` status contexts; block force-push and branch deletion; protect `v*` tags from update/deletion; restrict Actions permissions to read by default; require an explicit maintainer action to publish a draft release. Enable the dependency graph and Dependabot alerts. Dependency Review Action works on public repositories; private repositories need GitHub Advanced Security. Enable secret scanning/push protection and CodeQL default setup only when available for this repository/plan. GitHub supports CodeQL analysis for JavaScript/TypeScript, Rust and GitHub Actions, but enabling default setup, secret scanning and any private-repository security features still requires repository/account settings. Do not treat this documentation as proof those settings are active.

## Prepare and publish

1. Confirm `main` clean and synchronized with `origin/main`; finish Unreleased changelog entries.
2. Run `./deploy release patch|minor|major`. Review proposed files and confirm. Existing `scripts/release/prepare.mjs` updates version metadata and changelog, then runs `pnpm check`; it does not stage or commit files.
3. Review and commit prepared release metadata with the intended change. Push the branch through normal pull-request policy.
4. After the exact `main` commit has successful CI, run `./deploy build` and inspect the unsigned local app/DMG if desired.
5. On clean `main`, run `./deploy release tag`. It verifies version files, notes, local release-grade validation, exact-commit CI and tag absence before asking to create and push the annotated tag.
6. Release workflow validates the tag against `main` and exact-SHA CI, verifies signing configuration, repeats release-equivalent checks, and builds the universal signed release into a GitHub draft. Review DMG, updater archive/signatures, `latest.json`, release notes and release identity. Publish draft manually. Only then Homebrew workflow updates the tap.

Local release-equivalent builds are unsigned/ad-hoc validation artifacts. They verify binary architectures, bundle metadata, licenses, and DMG integrity; they do not verify production updater signatures or notarization. Never copy updater signing keys into a local workspace.

## CI and release recovery

CI checks use an isolated committed SHA and do not include dirty files. Release workflow checks use the tag commit and require the repository's `CI` workflow at `.github/workflows/ci.yml` to have a successful `push` run for that exact SHA on `main`. Failed, pending, skipped, cancelled, inaccessible or unrelated workflow runs are not successes. Draft creation is automated; publication is manual.

For version 0.1.9, first inspect without changing remote state:

```sh
git ls-remote --tags origin refs/tags/v0.1.9
gh release view v0.1.9 --json tagName,isDraft,isPrerelease,publishedAt,url
```

The known CI failure was resource ordering: `pnpm check` invoked Rust/Tauri build scripts before ignored `src-tauri/resources/licenses/` existed. Frontend license generation also reads the production bundle, so build it before generating notices. This branch makes both orders explicit.

If `v0.1.9` is absent and no release exists, keep existing history, merge the corrected pipeline through a normal PR, wait for successful CI on `main`, then create `v0.1.9` for the corrected main commit after confirming version metadata remains 0.1.9. If a `v0.1.9` tag already exists, never move or overwrite it. If it is published, preserve it and prepare a new patch release. If it is an unpublished draft/tag, inspect the failed run and draft identity; rerun the existing run only when its checked-out commit already contains the fix. Otherwise leave the immutable tag untouched and use a separately reviewed recovery release path. Never delete or replace a tag as an automatic retry.

For build diagnosis, download the run's seven-day WebKit failure artifact if present; for updater failures, inspect release workflow output without printing secret values. After a failed release draft, correct the source/pipeline and use a new reviewed release version if the immutable tag's source cannot be rebuilt safely. Homebrew recovery uses its manual workflow only after confirming the stable release is published; its verifier rejects drafts and prereleases.

## GitHub security settings

Keep repository default workflow permissions read-only. Grant `contents: write` only to the signed-draft job and scope the Homebrew token to `marnguye/homebrew-tap`. Protect `.github/workflows/**` changes through normal PR review and CI. Dependabot opens weekly npm, Cargo and Actions update PRs; all use the same `checks` CI job. The GitHub secret scanner, dependency review alerts and CodeQL alerts need feature availability and settings in the repository's Security tab; check that each is enabled before claiming coverage.
