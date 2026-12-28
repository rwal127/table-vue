# Plan 01 — `vue-tables` Core & Nuxt UI v4 Adapter

* **Author and owner:** `rwal127`
* **Status:** Approved (2026-12-28)
* **Date:** 2026-12-28

--------------------------------------------------------------------------------

## Overview

`vue-tables` provides a reusable Vue 3 table architecture inspired by
`anindosarker/shadcn-table` packaged as a clean, layered, domain-neutral npm
package. Plan 01 covers `vue-tables/core`, `vue-tables/nuxt-ui`,
`vue-tables/styles.css`, an internal Vite `playground/` demo app, automated
unit/component/E2E verification, and packaging checks.

## Problem Statement

Feature-rich Vue 3 data tables are commonly built inside monolithic application
trees:

- Composables become coupled to app-specific path aliases (`@/`), i18n helpers,
  and domain-specific row/status types.
- Large table SFCs mix layout, drag, resize, hover, column menus, toolbars,
  heat legends, filter chips, scroll fades, and rendering in one file.
- List tables duplicate toolbar, header menu, selection checkbox, and
  pagination glue around the same composables.
- Other Vue 3 projects cannot install or reuse those capabilities cleanly.

## Goals

1. Publish a clean, unscoped npm package `vue-tables` with explicit subpath
   exports (`.`, `./core`, `./nuxt-ui`, `./styles.css`).
2. Keep `vue-tables/core` 100% UI-agnostic (zero `@nuxt/ui` or host-app
   imports) with `@nuxt/ui` declared as an optional peer dependency.
3. Unify features from both `StatisticsTable` and `ClientsTable` into one
   composable engine and one thin `DataTable` composition shell split into
   focused single-responsibility SFCs.
4. Provide zero-dependency EN/RU i18n with typed `provide`/`inject` overrides.
5. Ship raw CSS tokens (`--vt-heat-*` with `--heat-*` aliases) and Tailwind v4
   `@utility` rules so light/dark themes and locked-column hatching work out of
   the box.
6. Verify every capability with Vitest, Playwright E2E against `playground/`,
   and a consumer tarball smoke test.

## Non-Goals

- Coupling to any specific host application or business domain.
- Implementing virtualization, row expansion, grouping/aggregation, inline/row/
  modal editing, density toggle, global search, or a Reka UI / `shadcn-vue`
  adapter (deferred to [Plan 02](02-shadcn-table-advanced-features.md)).
- Publishing to npm or pushing to GitHub without explicit owner instruction.
- Building a separate Storybook site (replaced by `playground/` for Plan 01).

## Owner Decisions

Summary of decisions confirmed 2026-12-28 (see also
[overview D1–D10](../overview/00-overview.md#decisions)):

- Package name is `vue-tables` (unscoped).
- Layered architecture: `/core` + `/nuxt-ui` + `/styles.css`.
- Standard npm distribution with local Vite `playground/` (excluded from tarball).
- Git remote `git@github.com:rwal127/vue-tables.git` with open-source privacy
  audit enforced on every commit.
- Implementation delegated to OpenCode (`opencode-go/deepseek-v4.1-flash`) via
  Orca orchestration under Antigravity coordination.

## Critical User Journeys (CUJs)

| # | Journey | Expected Behavior |
| --- | --- | --- |
| CUJ 1 | Column reorder (DnD) | User drags any unpinned header to a new slot; sibling headers slide aside to preview the drop (`previewShifts`); pinned columns show locked hatching and reject drops; on drop, body cells animate (FLIP) and the moved column flashes briefly; order persists in browser storage across reloads. |
| CUJ 2 | Column resize & auto-fit | User drags a header's right edge with pointer capture (rAF-throttled, clamped to 48–640 px); double-clicking the edge or choosing "Fit width to content" clears the fixed width and restores content sizing; widths persist across reloads. |
| CUJ 3 | Pin / hide / reset layout | From any column menu, user pins to start, pins to end, unpins, or hides the column; from the Columns menu, user toggles columns, toggles the total row, clicks "Show all", or clicks "Reset layout" to restore defaults. Pinned columns remain opaque and sticky. |
| CUJ 4 | Client column filters & pinned total | User opens "Filter" from a column menu; menu closes and hands focus cleanly to the new chip's popover; typing text or numeric/percent min–max filters rows immediately and recomputes the sticky top total row via `totalOf`. Removing chips or changing columns prunes stale filters. |
| CUJ 5 | Heatmap (share & rank) | Share columns tint cells across four 25-point steps obeying `positive`, `negative`, or `neutral` polarity. Rank columns rank non-zero values among all rows (unaffected by active filters). Users can toggle the whole heatmap, toggle individual legend tones (keeping numbers visible), or toggle heat per column from its menu. |
| CUJ 6 | Crosshair hover, scroll cues & fit-to-window | Hovering a body cell highlights its entire row and column with a hue-neutral veil (doubled + inset ring at the crosshair cell), suppressed during drag/resize. Table height fits its scrollable container and updates on resize; edge divider lines and faint shades appear only where hidden overflow exists. |
| CUJ 7 | In-page fullscreen | Clicking fullscreen expands the table and toolbar over the browser tab while keeping state mounted, exposing `fullscreen-start` and `fullscreen-center` slots; pressing Escape closes open popovers/menus first, then exits fullscreen and restores focus to the trigger. |
| CUJ 8 | CLS-free loading skeletons | Before `ready`, placeholder rows and optional placeholder columns hold the fitted frame height; while `loading`, existing structure and row count stay steady while numeric/tile cells swap to matching-height skeleton bars/tiles with zero vertical layout shift. |
| CUJ 9 | Server mode, pagination & row selection | In `mode: 'server'`, sorting and page changes emit events without reordering/slicing client rows. With `selectable`, an unmovable left-pinned checkbox column manages `v-model:rowSelection` (header checkbox toggles current page), enabling bulk actions in the `toolbar` slot. |

## Proposed Architecture

### Stack

Vue 3.5+, TypeScript strict, `@tanstack/vue-table` 8, `@vueuse/core` 13/14,
`@nuxt/ui` 4 (optional peer), Tailwind CSS 4, Vite + `vite-plugin-dts`,
Vitest + `@vue/test-utils` + `happy-dom`, Playwright, ESLint flat config.

### Subpath Exports

| Subpath | Source entry | Built artifacts | Purpose |
| --- | --- | --- | --- |
| `vue-tables` | `src/index.ts` | `dist/index.js`, `dist/index.d.ts` | Re-exports core + Nuxt UI adapter |
| `vue-tables/core` | `src/core/index.ts` | `dist/core/index.js`, `dist/core/index.d.ts` | UI-agnostic types, utils, i18n, composables |
| `vue-tables/nuxt-ui` | `src/nuxt-ui/index.ts` | `dist/nuxt-ui/index.js`, `dist/nuxt-ui/index.d.ts` | Nuxt UI v4 components and heat helpers |
| `vue-tables/styles.css` | `src/styles/tokens.css` | `dist/styles.css` | Raw CSS tokens and Tailwind v4 `@utility` classes |

Library build externalizes `vue`, `@tanstack/vue-table`, `@vueuse/core`, and
`/^@nuxt\/ui(\/.*)?$/`. Raw `src/styles/tokens.css` is copied directly to
`dist/styles.css` so Tailwind v4 consumer builds evaluate `@utility` rules.

### Core Utilities & Types (`src/core/`)

| Module | Contract |
| --- | --- |
| `types/table.ts` | Defines `TableRowBase` (`key`, optional `isTotal`), `TableSkeletonKind`, `TableMode` (`'client' | 'server'`), `TableSortItem`, `TablePaginationState`, `TableColumnDef<Row>`, `TableCellContext`, `TablePinSide`. |
| `utils/tableLayout.ts` | Defines `StorageLike`, `TableLayout`, `MIN_COLUMN_WIDTH` (48), `MAX_COLUMN_WIDTH` (640), `clampColumnWidth`, `browserStorage`, `readTableLayout`, `writeTableLayout`, `orderedIds`, `moveColumn`, `pinColumn`, `setColumnWidth`, `SlotBox`, `slotAt`, `previewShifts`. All storage calls are exception-safe. |
| `utils/heatStep.ts` | Defines `HEAT_STEPS` (4), `HeatPolarity` (`'positive' | 'negative' | 'neutral'`), `HeatTone`, `CountRank`, `heatStep`, `heatTone`, `heatBackground` (`var(--vt-heat-N, var(--heat-N))`), `heatRange`, `countRanks`. |
| `utils/columnFilter.ts` | Defines `FilterKind` (`'text' | 'number' | 'percent'`), `ColumnFilter`, `parseBound` (supports comma decimals), `isFilterActive`, `matchesFilter`. |
| `i18n/messages.ts` | Defines `TableMessages`, `TableLocale` (`'en' | 'ru'`), `enMessages`, `ruMessages`, and `formatMessage(template, params)` supporting `:name` placeholders. |

### Core Composables (`src/core/composables/`)

All composables follow options-object parameters, `MaybeRefOrGetter` + `toValue()`
where appropriate, `shallowRef` for primitives and replaced snapshots, and
`onScopeDispose` teardown.

| Composable | Responsibility |
| --- | --- |
| `useTableLayout` | Loads/persists `TableLayout` under a reactive storage key (null disables persistence); accepts optional custom `StorageLike`; exposes `layout`, `save`, `reset`, `isModified`. |
| `useColumnDrag` | Tracks drag state, computes `previewShifts`, guards against pinned columns, triggers `onReorder`, runs FLIP settle animation and column flash honoring `prefers-reduced-motion`. |
| `useColumnResize` | Handles right-edge pointer capture resize throttled via `requestAnimationFrame`, double-click auto-fit, width styles, and `sized(id)` check. |
| `useColumnFilters` | Manages active/open column filter chips, focus-safe popover handoff (`onMenuCloseAutoFocus`), column-change pruning, and `filteredRows`. |
| `useScrollCues` | Tracks `left`, `right`, `up`, `down` overflow flags plus unrounded `header` height, `top` offset (header + pinned total), `scrollbar` height, and `gutter` width. |
| `useFitToWindow` | Computes max-height down to nearest scrollable ancestor (minimum 320 px), observing window, scroller, and toolbar height changes. |
| `useCrosshairHover` | Tracks `hoveredRowId` and `hoveredColumnId` from pointer events, ignores `colSpan > 1` rows, suppresses hover when drag or resize is active. |
| `useTableI18n` | Typed `TABLE_I18N_KEY` injection key, `provideTableI18n`, and `useTableI18n` resolving locale (`'en'` default) and partial message overrides with `t(key, params?)`. |
| `useDataTable` | Headless orchestrator wiring `@tanstack/vue-table` (`useVueTable`, core/sorted/pagination row models) with layout persistence, pinning, ordering, visibility, client filters, rank map computation, top pinned total row, row selection, and `'client' | 'server'` modes. |

### Nuxt UI v4 Adapter Components (`src/nuxt-ui/`)

| File | Single Responsibility |
| --- | --- |
| `utils/heatCell.ts` | Builds a heatmap tile VNode with tabular nums, `@container` responsive share hiding (`@max-[5rem]:hidden`), and polarity/hidden-tone tint suppression. |
| `composables/useHeatColumns.ts` | Builders (`shareColumn`, `rankColumn`) producing `TableColumnDef<Row>` with `Intl.NumberFormat` formatting and accessible tooltip text. |
| `components/InPageFullscreen.vue` | Renders content inline or fixed over the browser tab without unmounting; Esc closes `[data-dismissable-layer]` overlays first, then exits and returns focus. |
| `components/TableHeatLegend.vue` | Global heatmap switch plus interactive tone swatches with `aria-pressed` and mirrored range labels. |
| `components/TableColumnFilters.vue` | Renders filter chips and popovers for text, number range, and percent range filters, plus "Clear filters" when multiple exist. |
| `components/TableHeaderCell.vue` | Renders one header cell: drag handle, icon (with optional custom color), sort button, `(i)` description tooltip, column menu (sort, filter, pin start/end/unpin, fit width, per-column heat toggle, hide), locked-stripes overlay during drag, and right-edge resize handle. |
| `components/TableToolbar.vue` | Renders top toolbar: Columns menu (Total row toggle, column checkboxes, Show all, Reset layout), fullscreen toggle, filter chips, heat legend, and `toolbar`, `toolbar-end`, `panel` slots. |
| `components/TablePagination.vue` | Renders pagination controls (`UPagination`) and row-range summary (`from–to of total`) for client or server pagination. |
| `components/DataTable.vue` | Thin generic composition shell uniting `UTable`, `InPageFullscreen`, `TableToolbar`, `TableHeaderCell`, `TablePagination`, scroll fade overlays, crosshair hover, selection checkbox column, row-click emit, and CLS-free skeletons. |

### `DataTable.vue` Public Contract

| Kind | Name | Behavior |
| --- | --- | --- |
| Prop | `columns` | Array of `TableColumnDef<Row>` |
| Prop | `rows` | Array of row objects (excluding total row) |
| Prop | `total` / `totalOf` | Optional pinned summary row and client-filter recompute callback |
| Prop | `layoutKey` | Optional browser storage key; omitted/null disables persistence |
| Prop | `storage` | Optional custom `StorageLike` implementation |
| Prop | `mode` | `'client'` (default) or `'server'` |
| Prop | `ready` / `loading` / `placeholderRows` / `blankRow` | CLS-free skeleton controls (default `placeholderRows = 20`) |
| Prop | `selectable` | Enables unmovable left-pinned checkbox selection column |
| Prop | `pagination` | Optional `{ page, pageSize, total }` config to display `TablePagination` |
| Prop | `defaultPinLeft` / `defaultPinRight` | Optional initial pinned column IDs when no layout is stored |
| Prop | `title` | Heading displayed in fullscreen top bar |
| Prop | `emptyText` | Overrides default localized empty state message |
| Prop | `fitToWindow` | Boolean toggle for automatic height fitting (default `true`) |
| Model | `fullscreen` | `boolean` for controlled in-page fullscreen |
| Model | `rowSelection` | `Record<string, boolean>` for controlled row selection |
| Model | `sorting` | `TableSortItem[]` for controlled sorting |
| Model | `page` | `number` (1-indexed) for controlled pagination |
| Emit | `row-click` | Emitted with `(row: Row, event: MouseEvent)` on data row click |
| Slot | `#toolbar`, `#toolbar-end`, `#panel` | Custom toolbar controls and collapsible filter panel below toolbar |
| Slot | `#fullscreen-start`, `#fullscreen-center` | Custom controls in the fullscreen header bar |
| Slot | `#<columnId>-cell` | Custom cell renderer override receiving `{ row, context, value }` |
| Slot | `#empty` | Custom empty state content |

## Alternatives Considered

| Alternative | Why rejected for Plan 01 |
| --- | --- |
| Nuxt UI v4 only (no `/core` split) | Couples headless layout/filter/heatmap logic to `@nuxt/ui`, making a future Reka UI / `shadcn-vue` adapter require a rewrite. |
| Standalone Reka UI / `shadcn-vue` only | Delays shipping the Nuxt UI v4 adapter; kept cleanly separated for Plan 02. |
| Copy-paste registry CLI only | Owner explicitly selected a standard npm package with subpath exports plus a local Vite playground. |
| `pnpm` workspaces monorepo | `pnpm` is not installed locally; a single npm package with subpath exports and excluded `playground/` matches `npm` cleanly without workspace overhead. |
| External `vue-i18n` peer dependency | Adds heavy setup friction; built-in EN/RU dictionaries with `provideTableI18n` work zero-config and still let consumers pass `vue-i18n` strings. |

## Risks and Mitigations

| Risk | Mitigation |
| --- | --- |
| `@nuxt/ui` v4 subpath imports fail in library build or consumer app | Externalize `/^@nuxt\/ui(\/.*)?$/` in `vite.config.ts` and validate via an isolated consumer tarball smoke test in Task 08. |
| Tailwind v4 `@utility` stripped during library build | Copy raw `src/styles/tokens.css` straight to `dist/styles.css` instead of bundling it through PostCSS. |
| `@tanstack/vue-table` v8 type mismatches with `@nuxt/ui` v4 `UTable` | Resolve and pin compatible version ranges during Task 02 bootstrap; keep typed adapter boundaries clean in `DataTable.vue` and `TableHeaderCell.vue`. |
| Layout shift (CLS) during loading transitions | Measure and assert identical table bounding box height between skeleton and loaded states in Playwright E2E (`Task 07`). |
| Accidental domain coupling or private data leakage | Coordinator inspects every worker diff for clean open-source boundaries, zero `@/` app aliases, and zero secrets/local paths. |

## Non-Functional Requirements

- **Type safety:** `vue-tsc --noEmit` passes in strict mode across library and playground.
- **Accessibility:** Keyboard-operable sort buttons, filter chips, menu items, fullscreen Esc close with focus return, `aria-pressed` on legend swatches, `aria-busy` on table during loading, and numeric values always rendered alongside heatmap color (never color alone).
- **Reduced motion:** Column FLIP animation respects `prefers-reduced-motion: reduce`.
- **Tarball hygiene:** `npm pack --dry-run` contains only `package.json`, `README.md`, `LICENSE`, and `dist/**`.
- **SSR safety:** All `window`, `localStorage`, `ResizeObserver`, and `matchMedia` accesses are guarded.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

### How this plan is carried out

- Coordinator completes Step 0 (git init, SDD/EGM docs, `dev` branch, Orca repo registration).
- Tasks 02–08 run sequentially via OpenCode workers (`--agent opencode --model opencode-go/deepseek-v4.1-flash`) through Orca orchestration.
- Each worker creates `feature/NN-{slug}` from `dev`, stays strictly inside its file allowlist below, verifies quality checks, and reports back.
- Coordinator reviews diff, runs any missing verification, merges into `dev`, updates `docs/progress/01-roadmap.md`, and dispatches the next task.

### Step 0 — Git & SDD/EGM Documentation (Coordinator)

Already specified in `AGENTS.md`, `docs/overview/`, `docs/plans/`, `docs/progress/`, `docs/api/`, `docs/qa/`.

### Task 02 — Bootstrap & Build Pipeline (`feature/02-bootstrap`)

| Action | File | Purpose |
| --- | --- | --- |
| NEW | `package.json` | Package metadata (`vue-tables`), subpath exports, peer & dev dependencies, scripts |
| NEW | `package-lock.json` | Locked npm dependencies |
| NEW | `tsconfig.json` | Strict TypeScript config for `src`, `playground`, `tests` |
| NEW | `tsconfig.build.json` | Declaration/build TypeScript config scoped to `src` |
| NEW | `vite.config.ts` | Multi-entry ESM library build + `vite-plugin-dts` + raw `tokens.css` copy to `dist/styles.css` |
| NEW | `vitest.config.ts` | Vitest config with `happy-dom` and `@vitejs/plugin-vue` |
| NEW | `eslint.config.js` | ESLint flat config for TypeScript + Vue 3 |
| NEW | `.gitignore` | Ignores `node_modules`, `dist`, coverage, Playwright artifacts, `.env*` |
| NEW | `.editorconfig` | Standard 2/4-space indentation, LF, trailing newline |
| NEW | `LICENSE` | MIT license (`rwal127`) |
| NEW | `README.md` | Initial package readme (finalized in Task 08) |
| NEW | `src/styles/tokens.css` | Raw `--vt-heat-*` tokens, `--heat-*` aliases, `locked-stripes` & `locked-stripes-soft` utilities |
| NEW | `src/index.ts` | Top-level barrel stub |
| NEW | `src/core/index.ts` | Core barrel stub |
| NEW | `src/nuxt-ui/index.ts` | Nuxt UI adapter barrel stub |

### Task 03 — Core Pure Utilities, Types & i18n (`feature/03-core-utils`)

| Action | File | Purpose |
| --- | --- | --- |
| NEW | `src/core/types/table.ts` | Core table interfaces and types |
| NEW | `src/core/utils/tableLayout.ts` | Generalized layout persistence, ordering, pinning, width clamp, drag slot/shift math |
| NEW | `src/core/utils/heatStep.ts` | Generalized 4-step heatmap math, polarity mapping, CSS var helper, count ranking |
| NEW | `src/core/utils/columnFilter.ts` | Text/number/percent filter parsing and matching |
| NEW | `src/core/i18n/messages.ts` | `TableMessages`, EN & RU dictionaries, `formatMessage` |
| MODIFY | `src/core/index.ts` | Export Task 03 types, utilities, and i18n |
| NEW | `tests/core/tableLayout.test.ts` | Ported & expanded layout tests |
| NEW | `tests/core/heatStep.test.ts` | Ported & expanded heatmap & rank tests |
| NEW | `tests/core/columnFilter.test.ts` | Ported & expanded filter matching tests |
| NEW | `tests/core/i18n.test.ts` | EN/RU key parity & interpolation tests |

### Task 04 — Core Vue 3 Composables (`feature/04-core-composables`)

| Action | File | Purpose |
| --- | --- | --- |
| NEW | `src/core/composables/useTableLayout.ts` | Reactive persisted layout composable |
| NEW | `src/core/composables/useColumnDrag.ts` | Drag-and-drop column reordering + FLIP settle animation |
| NEW | `src/core/composables/useColumnResize.ts` | Pointer-capture column resizing + double-click auto-fit |
| NEW | `src/core/composables/useColumnFilters.ts` | Client column filters with focus-safe popover handoff |
| NEW | `src/core/composables/useScrollCues.ts` | Four-edge scroll cues + header/total/scrollbar measurements |
| NEW | `src/core/composables/useFitToWindow.ts` | Scroll-container-aware max-height fitting |
| NEW | `src/core/composables/useCrosshairHover.ts` | Crosshair row/column hover tracking |
| NEW | `src/core/composables/useTableI18n.ts` | Typed `provideTableI18n` / `useTableI18n` |
| NEW | `src/core/composables/useDataTable.ts` | Headless TanStack Table v8 orchestrator (client & server modes) |
| MODIFY | `src/core/index.ts` | Export all 9 composables |
| MODIFY | `src/index.ts` | Re-export core barrel |
| NEW | `tests/core/composables/useTableLayout.test.ts` | Layout persistence & reset tests |
| NEW | `tests/core/composables/useColumnDrag.test.ts` | Drag shift, pinned guard, reorder tests |
| NEW | `tests/core/composables/useColumnResize.test.ts` | Resize clamp, fitColumn, widthStyle tests |
| NEW | `tests/core/composables/useColumnFilters.test.ts` | Open/filter/prune/focus-handoff tests |
| NEW | `tests/core/composables/useScrollCues.test.ts` | Overflow flag & dimension measurement tests |
| NEW | `tests/core/composables/useFitToWindow.test.ts` | Min-height & resize observer tests |
| NEW | `tests/core/composables/useCrosshairHover.test.ts` | Hover band, colSpan ignore, drag suppression tests |
| NEW | `tests/core/composables/useTableI18n.test.ts` | Defaults, provide/inject, override, interpolation tests |
| NEW | `tests/core/composables/useDataTable.test.ts` | Client & server modes, pinning, total row, ranks, selection, pagination |

### Task 05 — Nuxt UI v4 Adapter: Primitives & Helpers (`feature/05-nuxt-ui-primitives`)

| Action | File | Purpose |
| --- | --- | --- |
| NEW | `src/nuxt-ui/utils/heatCell.ts` | Heatmap cell VNode renderer with `@container` responsive share hiding |
| NEW | `src/nuxt-ui/composables/useHeatColumns.ts` | `shareColumn` and `rankColumn` column builders |
| NEW | `src/nuxt-ui/components/InPageFullscreen.vue` | In-tab fullscreen wrapper with Esc & focus restoration |
| NEW | `src/nuxt-ui/components/TableHeatLegend.vue` | Global heat toggle + per-tone swatch buttons |
| NEW | `src/nuxt-ui/components/TableColumnFilters.vue` | Active filter chips & text/number/percent popovers |
| NEW | `src/nuxt-ui/components/TableHeaderCell.vue` | Drag handle, icon, sort trigger, info hint, menu, locked overlay, resize handle |
| NEW | `src/nuxt-ui/components/TableToolbar.vue` | Columns menu, fullscreen toggle, filter chips, heat legend, slots |
| NEW | `src/nuxt-ui/components/TablePagination.vue` | Pagination bar and row range summary |
| MODIFY | `src/nuxt-ui/index.ts` | Export Task 05 helpers and child components |
| NEW | `tests/nuxt-ui/heatCell.test.ts` | Heat step/polarity/hidden-tone/container tests |
| NEW | `tests/nuxt-ui/InPageFullscreen.test.ts` | Open/close, Esc layer respect, focus return |
| NEW | `tests/nuxt-ui/TableHeatLegend.test.ts` | Toggle switch and tone swatch `aria-pressed` |
| NEW | `tests/nuxt-ui/TableColumnFilters.test.ts` | Summary formatting, updates, remove, clear all |
| NEW | `tests/nuxt-ui/TableHeaderCell.test.ts` | Sort trigger, pin/unpin/hide/heat menu actions, resize handle |
| NEW | `tests/nuxt-ui/TableToolbar.test.ts` | Columns menu toggles, total toggle, reset, slots |
| NEW | `tests/nuxt-ui/TablePagination.test.ts` | Range label and page change emit |

### Task 06 — Nuxt UI v4 Adapter: Unified `DataTable.vue` Shell (`feature/06-nuxt-ui-datatable`)

| Action | File | Purpose |
| --- | --- | --- |
| NEW | `src/nuxt-ui/components/DataTable.vue` | Generic composition shell combining all primitives and `useDataTable` |
| MODIFY | `src/nuxt-ui/index.ts` | Export `DataTable` |
| MODIFY | `src/index.ts` | Re-export `nuxt-ui` barrel alongside `core` |
| NEW | `tests/nuxt-ui/DataTable.test.ts` | Integration tests for client/server mode, selection, pagination, heatmap, filters, total row, pinning, skeletons, fullscreen, row-click, custom slots |

### Task 07 — Interactive Vite Playground & Playwright E2E (`feature/07-playground-e2e`)

| Action | File | Purpose |
| --- | --- | --- |
| NEW | `playground/index.html` | Playground HTML entry |
| NEW | `playground/vite.config.ts` | Vite app config with `@vitejs/plugin-vue`, `@nuxt/ui/vite`, `@tailwindcss/vite`, Valet proxy settings (`host: 127.0.0.1`, `port: 5179`, `strictPort: true`, `allowedHosts: ['vue-tables.test']`, WSS HMR on port 443 unless `PLAYWRIGHT=1`) |
| NEW | `playground/src/main.ts` | Mounts playground app with `@nuxt/ui` plugin |
| NEW | `playground/src/style.css` | Imports Tailwind CSS 4, `@nuxt/ui`, and `src/styles/tokens.css` |
| NEW | `playground/src/App.vue` | Demo switcher, Light/Dark toggle, EN/RU locale switcher |
| NEW | `playground/src/demos/AnalyticsHeatmapDemo.vue` | Share/rank heatmap, pinned total, deferred skeleton toggle, filters, fullscreen |
| NEW | `playground/src/demos/ServerTableDemo.vue` | Server sort/pagination simulation, selection checkboxes, bulk action bar, layout controls |
| NEW | `playground/src/data/mockAnalytics.ts` | Synthetic analytics dataset (domain-neutral) |
| NEW | `playground/src/data/mockUsers.ts` | Synthetic users dataset for server-mode demo |
| NEW | `playwright.config.ts` | Playwright config serving `playground/` with Chromium |
| NEW | `tests/e2e/table.spec.ts` | Browser E2E tests covering CUJs 1–9 including zero vertical CLS |

### Task 08 — Packaging, Consumer Smoke Test, Docs & QA (`feature/08-release-qa`)

| Action | File | Purpose |
| --- | --- | --- |
| MODIFY | `README.md` | Complete install, quick start (`/nuxt-ui`, `/core`, `/styles.css`), i18n, props/slots guide |
| MODIFY | `docs/api/00-overview.md` | Final verified API contract |
| MODIFY | `docs/qa/01-acceptance.md` | Checked CUJs and recorded command evidence |
| MODIFY | `docs/progress/01-roadmap.md` | Mark Tasks 02–08 done, update Release Status |
| MODIFY | `docs/progress/08-release-qa.md` | Check acceptance criteria |
| MODIFY (only if smoke test reveals export defect) | `package.json` or `vite.config.ts` | Minimal packaging/export fix |

### Verification Plan

- Per task: `npm run quality` (`typecheck`, `lint`, `test`, `build`).
- Task 07+: `npm run test:e2e` (Playwright headless Chromium against `playground/`).
- Task 07+ (manual/Orca): serve `npm run dev`, open `https://vue-tables.test` (Laravel Valet HTTPS proxy to `http://127.0.0.1:5179`) in Orca's built-in browser (`orca browser`), verify zero console errors, exercise both demos, and capture screenshots.
- Task 08: `npm pack --dry-run` + isolated temp consumer install & `tsc --noEmit` smoke test importing all four subpaths.
- Coordinator review after every task: allowlist check, open-source privacy & boundary check, Vue 3 best practices check, merge into `dev`.
