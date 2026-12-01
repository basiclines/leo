# Path 1 local verification baseline

This note records the existing workflow-equivalent checks on the clean
path-1 target before any task changes. It is a reproducible baseline, not a
claim that the path's acceptance gates are complete. Re-pin the target and
rerun checks whenever its head or the PR integration changes.

## Reproduce

From a clean checkout of the exact `development/path-1` commit, record the
commit, `git status --porcelain`, OS/architecture, Node and npm versions, and
the SHA-256 of `package-lock.json`. Run `npm ci`, then run each command below
from the repository root. Inspect generated and tracked changes afterward.
The `dist` script builds the bundles and generates the API tables in
`README.md`; it is not a full versioned docs-site preview.

There is no type-check script in this target's `package.json`. Run real-browser
and accessibility checks when validating changed rendering or lifecycle
behavior; these checks are not substituted by the baseline below.

## Baseline evidence

- Timestamp: 2026-12-01 UTC; command output timestamps span 09:46:31–09:46:38.
- Target and tested starting head: `development/path-1`
  at `b93a7bdf8fdb94ecd82e9733cc2605db07c17baf`.
- Working tree: clean before installation; no tracked or untracked changes
  after all commands.
- Environment: Linux x86_64, Node `v26.13.0`, npm `11.20.0`.
- Dependency provenance: `npm ci` using lockfile v3;
  `package-lock.json` SHA-256
  `642c3c17cb19b5e85d55082cec58416bf47c5794965204f1fb48c97a2636a6b0`.
- Browser: none used; browser and accessibility validation remain pending.
- Hosted CI: not requested or checked. The owner reports exhausted CI credits;
  these local results must not be described as hosted CI green.
- Automation identity: run
  `bf8bcb322f9515dbe856998e4b6647a74c21644c5b15aac99aab73624e28c938`,
  definition `1f38480a-02b1-5ad2-8ae5-fceb6c43e1dc`, revision
  `6ff9e7f1-5072-48d1-8662-ad2aba825cb2`, generation `5`. This identifies the
  frozen execution configuration and grants no additional authority.

| Command | Result | Retained output |
| --- | --- | --- |
| `npm ci` | exit 0 | [npm-ci.log](verification/path-1-baseline-2026-12-01/npm-ci.log) |
| `npm test` | exit 0; 5 files, 59 tests passed | [npm-test.log](verification/path-1-baseline-2026-12-01/npm-test.log) |
| `npm run build` | exit 0 | [npm-build.log](verification/path-1-baseline-2026-12-01/npm-build.log) |
| `npm run build:examples` | exit 0 | [npm-build-examples.log](verification/path-1-baseline-2026-12-01/npm-build-examples.log) |
| `npm run test:examples` | exit 0; built examples passed | [npm-test-examples.log](verification/path-1-baseline-2026-12-01/npm-test-examples.log) |
| `npm run dist` | exit 0; bundles and README API tables generated | [npm-dist.log](verification/path-1-baseline-2026-12-01/npm-dist.log) |
| `git diff --check` | exit 0 | [git-diff-check.log](verification/path-1-baseline-2026-12-01/git-diff-check.log) |

The environment, dependency identity and exact exit codes are recorded in
[environment.txt](verification/path-1-baseline-2026-12-01/environment.txt) and
[results.txt](verification/path-1-baseline-2026-12-01/results.txt).
This baseline does not close the real-browser, accessibility, full docs-site
preview or independent-review gates.
