# 06 — Nuxt UI v4 Adapter: Unified `DataTable.vue` Shell

## Context

Assemble the unified, generic `DataTable.vue` composition shell combining
`useDataTable`, `UTable`, and all Task 05 child components into one clean API
that supports both analytics heatmap tables and server-paginated selectable
list tables.

**Read first:** [Plan 01 — `DataTable.vue` Public Contract](../plans/01-vue-tables-core-and-nuxt-ui.md#datatablevue-public-contract),
[Plan 01 — Task 06 allowlist](../plans/01-vue-tables-core-and-nuxt-ui.md#task-06--nuxt-ui-v4-adapter-unified-datatablevue-shell-feature06-nuxt-ui-datatable).

## Concept

- Thin composition shell using `<script setup lang="ts" generic="Row extends TableRowBase">`.
- Unifies `StatisticsTable` features (DnD, resize, pin, hide, layout storage,
  column filters, pinned total row, heatmap + legend, crosshair hover, scroll
  cues, fit-to-window, fullscreen, CLS-free skeletons) with `ClientsTable`
  features (client/server sorting & pagination, left-pinned unmovable selection
  checkbox column, row click emit, custom cell slots).
- Uses dynamic `--vt-header-height` CSS variable so the pinned total row sticks
  flush beneath multi-line headers.
- Opaque pinned cells ensure scrolling cells never bleed behind frozen columns.

## Contract

- Matches every prop, `v-model`, emit, and slot listed in Plan 01's
  `DataTable.vue` Public Contract table.
- Exposes `DataTable` from both `src/nuxt-ui/index.ts` and `src/index.ts`.
- Keeps `vue-tables/core` free of any `@nuxt/ui` import.

## Acceptance criteria

- [x] `tests/nuxt-ui/DataTable.test.ts` covers rendering, client & server
      sorting/pagination, row selection checkboxes, client filters + recomputed
      total row, pinning, visibility/layout persistence, heatmap toggles,
      skeleton loading state, fullscreen toggle, row-click emit, and custom
      cell slots.
- [x] `npm run quality` passes (`typecheck`, `lint`, `test`, `build`).
- [x] Only files listed in Plan 01's Task 06 allowlist are touched.
