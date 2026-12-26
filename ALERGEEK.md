# Alergeek Ventures build of Kaneo

This fork exists only to run Kaneo at `https://kaneo.alergeek.cloud` with
patches upstream has not released yet. The fork's `main` mirrors upstream; it
carries nothing of ours.

## Branches

- `alergeek/<major>.<minor>`: the deployed line. It starts at upstream's
  release tag `v<major>.<minor>.<patch>` and adds our patches on top, one
  commit each, plus one commit with this file and
  `.github/workflows/alergeek-image.yml`.
- `feat/<name>`: each patch rebased onto upstream `main`, as one commit, ready
  for a person to submit upstream. Upstream's `AI_POLICY.md` requires that the
  pull request description and comments are written by a human.

## Patches on this line

| Patch | Upstream | Branch for upstream |
| --- | --- | --- |
| `feat(mcp): add get_asset tool` | issue #1945, earlier PR #1835 (closed) | `feat/mcp-get-asset` |
| `feat: apps with their own identity, key, and signed events` | none yet | `feat/apps` |
| `feat(web): add Ocena view for rating tasks` | ours only, see below | none |

Drop a patch once an upstream release contains it.

### Ocena view

The `ocena` project layout rates tasks with the `taśma` and `warsztat` workspace
labels. It is for our process, so its text is Polish and not in `i18n/`. It
reads suggestions from the `## Ocena` section of a task description
(`apps/web/src/components/rating/hint.ts`). Upstream `main` has plugins with
project views; once a release includes them, turn this patch into a plugin.

### Database migrations in a patch

Drizzle skips every migration whose journal `when` is not later than the last
one applied. A patch's migration therefore takes the previous `when` plus one,
never today's date, and its SQL must be safe to run twice. When moving to a new
release, renumber it to the end of upstream's journal the same way. If upstream
releases a migration with the same or an earlier `when` (2.53.x may), apply that
one by hand or give it a later `when` on our line.

`0081_apps` on 2.53 uses `1795887239170`.

## Image

Every push to an `alergeek/*` branch builds `Dockerfile.kaneo` for
`linux/amd64` on a GitHub-hosted runner and pushes
`ghcr.io/alergeek-ventures/kaneo:<version>-av.<commit>`. The run summary prints
the digest. Coolify deploys the image by digest
(`ghcr.io/alergeek-ventures/kaneo@sha256` with the digest as the tag), like the
upstream image before it. The deployment, the rollback and the instance's
settings are described in the infrastructure repository's README, section
"Kaneo in Coolify".

## Moving to a new upstream release

1. `git fetch upstream --tags` and read the release notes (database
   migrations, renamed environment variables).
2. `git switch -c alergeek/<new> v<new>` and
   `git cherry-pick <patches> <this-file commit>` from the previous line. Fix
   conflicts. A patch that upstream already contains is dropped.
3. Run the patches' focused tests, e.g. `pnpm --filter @kaneo/mcp test` and
   `pnpm --filter @kaneo/api exec vp test run --config vitest.config.ts ../../tests/api/mcp-tools.test.ts`,
   and `pnpm --filter @kaneo/api typecheck`.
4. Push the branch, take the digest from the workflow run, back up the
   database and deploy the digest in Coolify.

Keep `feat/<name>` current with `git rebase upstream/main` when upstream
changes the patched code, so the patch stays ready to submit.