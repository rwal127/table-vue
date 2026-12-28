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

- [x] `npm run quality` and `npm run test:e2e` pass — Node `v26.12.0`, npm
      `11.20.0`: `vue-tsc --noEmit`, `eslint .`, Vitest 21 files / 177 tests
      passed, Vite 8.4.6 build succeeded; Playwright 10 passed (4.5 s, headless
      Chromium). Full evidence in
      [01-acceptance.md](../qa/01-acceptance.md#build-hygiene--packaging-gates).
- [x] `npm pack --dry-run` lists only `package.json`, `README.md`, `LICENSE`,
      and `dist/**` — 37 files (3 root files + 34 `dist/**`), zero
      `playground/`, `docs/`, or `tests/`; 100.8 kB packed, 366.3 kB unpacked,
      shasum `20406cb787fb5e3a66f8327af7566966bb3eb85f`.
- [x] Isolated consumer tarball smoke test passes `tsc --noEmit` — temp project
      outside git (`mktemp -d`) installed the packed tarball plus `vue`,
      `@tanstack/vue-table`, `@vueuse/core`, `@nuxt/ui`, `typescript`, and
      `vue-tsc`; imports covered runtime symbols and types from
      `vue-tables`, `vue-tables/core`, and `vue-tables/nuxt-ui`;
      `vue-tables/styles.css` resolved to `dist/styles.css` with tokens and
      `@utility` rules present; `npx tsc --noEmit` and `npx vue-tsc --noEmit`
      exited 0 (`skipLibCheck: false`); temp directory removed. No export defect
      found, so `package.json` / `vite.config.ts` stayed untouched.
- [x] `README.md`, `docs/api/00-overview.md`, `docs/qa/01-acceptance.md`, and
      `docs/progress/01-roadmap.md` are complete and accurate — README covers
      install, peer dependencies, styles, `/nuxt-ui` and `/core` quick starts,
      i18n, props/slots, and local playground commands; API overview records
      verified subpath exports, contracts, and CSS tokens without code blocks.

## Verified results

| Command | Result |
| --- | --- |
| `npm run quality` | Passed (typecheck, lint, 21 Vitest files / 177 tests, build) |
| `npm run test:e2e` | 10 passed (4.5 s, headless Chromium) |
| `npm pack --dry-run` | 37 files; only LICENSE, README.md, package.json, `dist/**` |
| Consumer tarball smoke test | `tsc --noEmit` exit 0; `vue-tsc --noEmit` exit 0; styles resolved |
| Privacy grep (tracked files) | Zero matches (exit 1) |
| Node / npm | `v26.12.0` / `11.20.0` |

## Follow-ups for coordinator

- Rewrite the unpushed git history to remove the legacy author email before
  push; tracked files are already clean.
- Merge `feature/08-release-qa` into `dev` and fast-forward `main` to `dev`;
  no push or npm publish unless explicitly requested.
- Only the Task 08 allowlisted docs were modified.
