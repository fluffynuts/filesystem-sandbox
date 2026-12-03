# Releasing filesystem-sandbox

Releases are published by GitHub Actions (`.github/workflows/release.yml`) using npm
**trusted publishing**: the workflow proves its identity to npm with OIDC, so there is no
npm token, no `npm login` and no 2FA prompt.

| event | what happens | npm tag |
| --- | --- | --- |
| a pull request from this repo (not dependabot) whose tests pass | publishes a **beta**: keeps major.minor, increments patch (1.32.0 -> 1.32.1); nothing is committed; a comment with the version is added to the PR | `beta` |
| a merge to `master` whose tests pass | publishes a **stable** release: keeps major, increments minor, patch 0 (1.32.1 -> 1.33.0); commits `:bookmark: bump package version to X` to master, tags `vX` and creates a GitHub release with generated notes | `latest` |

The version is worked out from the highest version on npm and in `package.json`
(`.github/scripts/next-release-version.js`, tests in `tests/github-scripts`), so betas keep
counting up and two builds can't pick the same version. Publishes are serialised.

A release needs the test matrix (`run-all-tests.yml`: Node 14, 22 and 24, which includes the
packaging test that packs the package and installs it into a throwaway consumer) to pass.

## What doesn't publish

Changes which only touch `tests/`, `.github/`, markdown, lockfiles or `.gitignore` run the tests
but publish nothing (`.github/scripts/is-shipping-change.js`). Anything else counts as a change to
the package, including `package.json`. No beta is published for pull requests from forks or dependabot.

## One-time setup

### On npmjs.com (maintainer, with 2FA)

1. Sign in at https://www.npmjs.com and open https://www.npmjs.com/package/filesystem-sandbox
2. Open the package's **Settings** tab.
3. Find the **Trusted Publisher** section and choose **GitHub Actions**.
4. Fill in:
   - Organization or user: `fluffynuts`
   - Repository: `filesystem-sandbox`
   - Workflow filename: `release.yml` (with the extension; case-sensitive)
   - Environment name: leave empty (the workflow uses no GitHub environment)
5. Allowed actions: tick **Allow `npm publish`** and **Allow `npm dist-tag`** (the workflow publishes
   with `--tag beta` and `--tag latest`).
6. Choose **Set up connection**. npm does **not** validate the values when you save: a typo only shows
   up as an authentication error on the first publish.

### On GitHub

- If `master` is protected, the stable release pushes the version-bump commit to it as
  `github-actions[bot]`: allow that (or exempt it from the rule), or the push step fails after the
  package is already published.
- Settings > Actions > General > Workflow permissions: the workflow requests the permissions it needs
  itself, but the repository must not restrict them below that.

## Trying it

1. **Dry run** (changes nothing): GitHub > Actions > Release > Run workflow, branch `master`, kind `beta`,
   leave *dry run* ticked. A dry run does **not** exercise the OIDC login.
2. **First real beta**: open a pull request from a branch in this repo. When the tests pass the PR gets a
   comment with the version. Check with `npm view filesystem-sandbox dist-tags`.
3. **First real stable release**: merge that pull request.

If a publish fails with an authentication error, check in this order: workflow filename and case in the
trusted publisher settings; that the job has `id-token: write`; the npm version check step (needs
npm >= 11.5.1); the two allowed-action options above.

## If a stable release publishes but the follow-up fails

The package is published before the version bump is committed. If the commit/push/release step fails,
the version is on npm but not in git: bump `package.json` to that version, commit
`:bookmark: bump package version to X`, tag `vX`, and create the GitHub release by hand.

## Releasing by hand

`npm run release-beta` (patch, `beta` tag) and `npm run release` (minor, `latest`) still work through
zarro; they need `npm login` and your 2FA code.

## Major releases

Set `version` in `package.json` to `<major>.0.0` in the pull request. The highest version on npm or in
`package.json` is the base, so the first beta is `<major>.0.1` and the first stable is `<major>.1.0`.
