# 01 — Roadmap

Tasks below are ordered by dependency. Each task links to its brief; its file
allowlist is the matching table in
[plan 01](../plans/01-vue-tables-core-and-nuxt-ui.md#detailed-implementation-plan).
Mark `- [x]` after the coordinator reviews, verifies, and merges into `dev`.

## Step 0 — Repository & Planning

- [x] **Git init, SDD/EGM docs & Orca setup** — initialized `vue-tables` git repo
      for public open-source release, created `AGENTS.md`, `CLAUDE.md` symlink,
      and full `docs/` tree (`overview`, `plans`, `progress`, `api`, `qa`).

## Phase 1 — Foundation

- [x] **[02 — Bootstrap](02-bootstrap.md)** — `package.json` (`vue-tables`,
      subpath exports, optional `@nuxt/ui` peer), TypeScript, Vite library build,
      Vitest, ESLint, `src/styles/tokens.css`, stub barrels, `LICENSE`, `README.md`.
- [x] **[03 — Core utils, types & i18n](03-core-utils.md)** — core types,
      `tableLayout`, `heatStep`, `columnFilter`, built-in EN/RU messages, and
      Vitest unit tests. **Required by 04.**
- [x] **[04 — Core composables](04-core-composables.md)** — all 9 UI-agnostic
      Vue 3 composables including `useDataTable` on `@tanstack/vue-table` v8,
      plus unit tests. **Required by 05 and 06.**

## Phase 2 — Nuxt UI v4 Adapter

- [x] **[05 — Nuxt UI primitives & helpers](05-nuxt-ui-primitives.md)** —
      `heatCell`, `useHeatColumns`, `InPageFullscreen`, `TableHeatLegend`,
      `TableColumnFilters`, `TableHeaderCell`, `TableToolbar`, `TablePagination`,
      and component tests. **Required by 06.**
- [x] **[06 — Unified `DataTable.vue` shell](06-nuxt-ui-datatable.md)** —
      generic composition shell unifying client/server modes, selection,
      pagination, heatmap, pinned total, scroll cues, crosshair hover, fullscreen,
      and CLS-free skeletons, plus integration tests. **Required by 07.**

## Phase 3 — Verification & Release

- [x] **[07 — Playground & Playwright E2E](07-playground-e2e.md)** — interactive
      Vite demo app (Analytics Heatmap + Server Table + Light/Dark + EN/RU) and
      Playwright E2E suite verifying CUJs 1–9 including zero vertical CLS.
- [x] **[08 — Packaging, docs & QA acceptance](08-release-qa.md)** —
      `npm pack --dry-run` (37 files, only `LICENSE`, `README.md`,
      `package.json`, `dist/**`), isolated consumer import/typecheck smoke test
      (`tsc --noEmit` and `vue-tsc --noEmit` exit 0), finalized `README.md`,
      `docs/api/00-overview.md`, `docs/qa/01-acceptance.md`; Node `v26.12.0`,
      npm `11.20.0`; clean history rewrite and `main`/`dev` sync complete.
- [x] **09 — Interactive E2E audit fixes, lint checkers & regression tests** —
      fixed selected-row highlight and opaque pinned `th`/`td` inline
      backgrounds (preventing scroll bleed-through), select-checkbox hover
      contrast above hover overlays, overlay stacking (`isolate` + `z-50`),
      comma-decimal filter inputs, `useFitToWindow` ancestor bottom insets,
      narrow header container queries, RU heat legend accessible name, and
      offline playground icon collections; hardened `eslint.config.js` and
      added `scripts/check-privacy.mjs` (`lint:privacy`). Verified with 183
      Vitest tests, 15 Playwright E2E tests, and full `orca browser` visual
      screenshot pass across light/dark, EN/RU, fullscreen, and `320×600`.

## Release status

| Target | Version / Branch | State | Notes |
| --- | --- | --- | --- |
| Local repo | `main` / `dev` | release ready | All Plan 01 tasks (02–09) complete, verified, and synced on `main` and `dev` with clean open-source history |
| GitHub remote | `git@github.com:rwal127/vue-tables.git` | configured, not pushed | Push only on explicit owner request |
| npm package | `vue-tables@0.1.0` | tarball verified, not published | `npm pack --dry-run`: 37 files, 100.8 kB packed / 366.3 kB unpacked; no publish |

## Spec amendments log

When an implementation must differ from Plan 01, update Plan 01 in the same
merge and add one entry here: task, what changed, why.

- Task 02: resolved `typescript` `6.0.3` (`<6.1.0` for `typescript-eslint`),
  `vite` `8.4.6`, `vue` `3.5.48`, `@tanstack/vue-table` `8.21.3`, `@nuxt/ui`
  `4.13.3`, `@vueuse/core` `14.4.0`; enabled `passWithNoTests: true` in
  `vitest.config.ts` and excluded `tests/e2e/**`. Added `@vitejs/plugin-vue`
  to `vite.config.ts` during coordinator review so `.vue` SFCs compile cleanly.
- Owner request (D11): configured Laravel Valet HTTPS proxy
  `https://vue-tables.test` -> `http://127.0.0.1:5179` as the local debug
  server, verified inside Orca's built-in browser (`orca browser`).
- Owner request (open-source privacy gate): scrubbed all local paths, SSH key
  paths, private repo names, and domain-specific references from tracked docs
  and enforced per-commit privacy checks prior to any GitHub push.
