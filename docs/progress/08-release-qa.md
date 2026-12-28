# 08 — Packaging, Consumer Smoke Test, Docs & QA Acceptance

## Context

Validate the built npm tarball as an external consumer would install it,
finalize public docs (`README.md`, `docs/api/00-overview.md`,
`docs/qa/01-acceptance.md`), and record final acceptance evidence before fast-
forwarding `main` to `dev`.

**Read first:** [Plan 01 — Verification Plan](../plans/01-vue-tables-core-and-nuxt-ui.md#verification-plan),
[Plan 01 — Task 08 allowlist](../plans/01-vue-tables-core-and-nuxt-ui.md#task-08--packaging-consumer-smoke-test-docs--qa-feature08-release-qa).

## Concept

- Inspect `npm pack --dry-run` to ensure only `package.json`, `README.md`,
  `LICENSE`, and `dist/**` are packaged (no `playground/`, `docs/`, `tests/`).
- Pack the tarball and install it into an isolated temporary TypeScript
  project outside the repo; verify imports and `tsc --noEmit` across
  `vue-tables`, `vue-tables/core`, `vue-tables/nuxt-ui`, and
  `vue-tables/styles.css`, then remove the temporary project.
- Finalize usage documentation and record verified command outputs in the QA
  acceptance doc and roadmap.

## Contract

- No code changes outside `package.json` / `vite.config.ts` export fixes if
  the consumer smoke test actually uncovers one.
- Temporary smoke test directory is cleaned up completely.
- Do not run `npm publish` or `git push`.

## Acceptance criteria

- [ ] `npm run quality` and `npm run test:e2e` pass.
- [ ] `npm pack --dry-run` lists only `package.json`, `README.md`, `LICENSE`,
      and `dist/**`.
- [ ] Isolated consumer tarball smoke test passes `tsc --noEmit`.
- [ ] `README.md`, `docs/api/00-overview.md`, `docs/qa/01-acceptance.md`, and
      `docs/progress/01-roadmap.md` are complete and accurate.
