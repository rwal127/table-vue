# 07 — Interactive Vite Playground & Playwright E2E Suite

## Context

Build a local Vite + Nuxt UI v4 playground exercising every Plan 01 feature
with synthetic, generic datasets, and add a Playwright E2E suite verifying
real browser behavior and zero vertical CLS.

**Read first:** [Plan 01 — CUJs 1–9](../plans/01-vue-tables-core-and-nuxt-ui.md#critical-user-journeys-cujs),
[Plan 01 — Task 07 allowlist](../plans/01-vue-tables-core-and-nuxt-ui.md#task-07--interactive-vite-playground--playwright-e2e-feature07-playground-e2e).

## Concept

- `playground/` runs directly against `../src/nuxt-ui`, `../src/core`, and
  `../src/styles/tokens.css`, configured with `@vitejs/plugin-vue`,
  `@nuxt/ui/vite`, and `@tailwindcss/vite`, bound to `127.0.0.1:5179` with
  `strictPort: true` and `allowedHosts: ['vue-tables.test']` so Laravel Valet
  proxies `https://vue-tables.test` cleanly (WSS HMR on port 443 disabled when
  `PLAYWRIGHT=1`).
- Two switchable demos plus global Light/Dark and EN/RU toggles:
  1. **Analytics Heatmap Demo** — share columns (positive, negative, neutral),
     rank columns, pinned total row, client column filters, heat legend,
     deferred loading/skeleton toggle, in-page fullscreen with header controls.
  2. **Server Table Demo** — simulated server-side sorting and pagination,
     selection checkboxes with bulk-action bar in `#toolbar`, pinned columns,
     drag reorder, resize, layout reset.
- Playwright runs headless Chromium against the playground dev/preview server.

## Contract

- `playground/` uses synthetic, generic datasets only and is excluded from
  the published npm package via `"files"`.
- E2E suite tests drag-and-drop reorder + reload persistence, column resize +
  double-click reset, pin/unpin, column filter chip + recomputed total, heat
  global/tone toggles, fullscreen open + Esc close + focus return, server
  pagination/sort + row selection bulk counter, and zero vertical CLS between
  skeleton and loaded states.

## Acceptance criteria

- [ ] `npm run quality` passes (`typecheck`, `lint`, `test`, `build`).
- [ ] `npm run test:e2e` passes all Playwright tests in headless Chromium.
- [ ] `https://vue-tables.test` loads cleanly in Orca's built-in browser with
      zero console errors (verified by coordinator after Task 07 merges).
- [ ] Only files listed in Plan 01's Task 07 allowlist are touched.
