# 05 — Nuxt UI v4 Adapter: Primitives & Helpers

## Context

Create the focused, single-responsibility Nuxt UI v4 SFCs and heatmap helpers
under `src/nuxt-ui/` that compose the table UI cleanly.

**Read first:** [Plan 01 — Nuxt UI v4 Adapter Components](../plans/01-vue-tables-core-and-nuxt-ui.md#nuxt-ui-v4-adapter-components-srcnuxt-ui),
[Plan 01 — Task 05 allowlist](../plans/01-vue-tables-core-and-nuxt-ui.md#task-05--nuxt-ui-v4-adapter-primitives--helpers-feature05-nuxt-ui-primitives).

## Concept

- All user-visible strings come from `useTableI18n()`.
- `heatCell.ts` renders compact tabular-numeral heatmap tiles using
  `--vt-heat-*` tokens and `@container` responsive hiding for shares.
- `useHeatColumns.ts` provides `shareColumn` and `rankColumn` builders using
  `Intl.NumberFormat` and accessible hover titles.
- Six focused SFCs: `InPageFullscreen.vue`, `TableHeatLegend.vue`,
  `TableColumnFilters.vue`, `TableHeaderCell.vue`, `TableToolbar.vue`, and
  `TablePagination.vue` — each with typed `defineProps`, `defineEmits`,
  `defineModel`, and zero business/domain logic.

## Contract

- Every SFC uses `<script setup lang="ts">`, PascalCase names, `shallowRef` for
  primitives, `useTemplateRef` for DOM refs, and no prop mutation.
- `InPageFullscreen.vue` keeps slot content mounted across open/close, checks
  `[data-dismissable-layer]` before closing on Escape, and returns focus to
  the previously active element.
- `TableHeatLegend.vue` exposes `aria-pressed` on each tone swatch and always
  keeps numbers visible when tones are toggled off.
- `TableHeaderCell.vue` renders drag handle, icon (with optional custom color),
  sort trigger, info tooltip, column menu (sort, filter, pin start/end/unpin,
  fit width, per-column heat toggle, hide), locked-stripes overlay when drag is
  active on a pinned column, and right-edge resize handle.
- `TableToolbar.vue` exposes `toolbar`, `toolbar-end`, and `panel` slots plus
  Columns menu, fullscreen button, filter chips, and optional heat legend.
- `src/nuxt-ui/index.ts` exports all Task 05 helpers and components.

## Acceptance criteria

- [x] Component/helper tests exist and pass for `heatCell`, `InPageFullscreen`,
      `TableHeatLegend`, `TableColumnFilters`, `TableHeaderCell`,
      `TableToolbar`, and `TablePagination`.
- [x] `npm run quality` passes (`typecheck`, `lint`, `test`, `build`).
- [x] Only files listed in Plan 01's Task 05 allowlist are touched.
