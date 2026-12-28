# 04 — Core Vue 3 Composables

## Context

Extract and generalize the stateful Vue 3 composables under `src/core/composables/`,
adding `useCrosshairHover`, `useTableI18n`, and the headless `useDataTable`
orchestrator backed by `@tanstack/vue-table` v8.

**Read first:** [Plan 01 — Core Composables](../plans/01-vue-tables-core-and-nuxt-ui.md#core-composables-srccorecomposables),
[Plan 01 — Task 04 allowlist](../plans/01-vue-tables-core-and-nuxt-ui.md#task-04--core-vue-3-composables-feature04-core-composables).

## Concept

- Every composable is small, focused, typed, uses options objects and
  `MaybeRefOrGetter` + `toValue()` for reactive inputs, uses `shallowRef` for
  primitives and replaced snapshots, and cleans up timers/listeners via
  `onScopeDispose`.
- `useTableLayout` loads persisted layout on mount and saves/resets safely
  (supporting custom `StorageLike` and null key to disable persistence).
- `useColumnDrag` measures slot boxes on drag start, computes preview shifts,
  blocks drops on pinned columns, invokes `onReorder`, and plays FLIP + flash
  animations respecting `prefers-reduced-motion`.
- `useColumnResize` performs pointer-capture right-edge resizing throttled to
  one update per animation frame, plus double-click auto-fit.
- `useColumnFilters` manages filter chips, prevents menu-close focus races
  via `onMenuCloseAutoFocus`, and prunes filters when columns disappear.
- `useScrollCues` tracks four overflow flags plus exact header height, pinned
  top offset, horizontal scrollbar height, and vertical scrollbar gutter.
- `useFitToWindow` fits max-height inside the nearest vertical scroll ancestor
  with a 320 px floor, observing window, scroller, and toolbar resizes.
- `useCrosshairHover` tracks hovered row/column IDs while ignoring `colSpan > 1`
  and suppressing hover during drag or resize.
- `useTableI18n` supports app-level `provideTableI18n` and per-table overrides.
- `useDataTable` coordinates `@tanstack/vue-table` v8 with layout, pinning,
  ordering, visibility, client filters, rank heatmap computation, pinned top
  total row, selection, and `'client' | 'server'` sorting/pagination modes.

## Contract

- Zero `@nuxt/ui` or host-app imports in `src/core/`.
- `src/core/index.ts` exports all 9 composables and their option/return types.
- `src/index.ts` re-exports `src/core/index.ts`.
- `useDataTable` never slices or sorts rows when `mode === 'server'`.

## Acceptance criteria

- [x] Unit tests cover all 9 composables including `useDataTable` in both
      client and server modes, pinning, total row recomputation, rank heat
      calculation (unaffected by filters), selection, and pagination.
- [x] `npm run quality` passes (`typecheck`, `lint`, `test`, `build`).
- [x] Only files listed in Plan 01's Task 04 allowlist are touched.
