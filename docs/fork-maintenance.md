# Fork Maintenance

## Purpose

This fork tracks `zen-browser/desktop` while keeping fork-specific automation, documentation, and experiments isolated from upstream product work. Keep fork-only changes small enough to review and rebase independently.

## Upstream Sync

Sync from upstream `dev` before starting a feature branch. After syncing, run the relevant local checks for the files you plan to change. If a change is useful to the wider Zen Browser project, prepare it so it can be proposed upstream without depending on fork-only policy.

## Branch Policy

Use `dev` as the integration branch. Create short-lived branches for each change. Agent-authored work should use the `codex/` prefix unless a maintainer requests another branch name.

## Issue Routing

Route general Zen Browser product bugs and feature requests to `zen-browser/desktop`. Use this fork for build, automation, documentation, and experiment issues that only apply here.

## Local Verification

Run the fork documentation check before opening changes that touch README, issue templates, or fork maintenance docs:

```bash
python scripts/check_fork_docs.py
```

Run the unit tests for the checker after changing the script:

```bash
python -m unittest scripts.tests.test_check_fork_docs
```

## Browser Harness Notes

Zen browser-chrome tests must be registered with Mozilla's test manifest backend before `mach test` can resolve them. Keep `src/moz-build.patch` limited to `DIRS += ["zen/tests"]` so the harness reads `src/zen/tests/moz.build` without validating the full production `zen/moz.build` tree.

If `surfer import` reports git patches as applied but generated files do not change, check for Git prefix skipping from inside `engine/`. In this workspace, applying root-level engine patches needed an explicit engine directory prefix, for example `git apply --directory=engine src/moz-build.patch`.

On Windows, the full browser harness needs a real short-path engine checkout. Use the harness prep script after `surfer download` and `surfer import` have created `engine/`:

```bash
npm run test:harness:windows -- --dry-run
npm run test:harness:windows -- --target-engine C:\zen-mach-src
```

The script mirrors `engine/` to a short path, writes an artifact-mode MSVC `.mozconfig`, runs `mach configure`, regenerates the `TestManifest` backend, and verifies test discovery with `mach test-info report --show-manifests`. Add `--run-tests` when the short-path source has Git or Mercurial metadata that artifact install can use.

The latest local retry resolved `zen/tests/preferences` to 2 tests in 1 manifest. A full `mach test zen/tests/preferences` still needs an artifact-capable Git or Mercurial engine checkout; running from the extracted source copy fails artifact installation with `ValueError: Must provide path to exactly one of hg and git`.
