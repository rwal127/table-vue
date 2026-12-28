# Plans — Index

Short list of design plans for `vue-tables`. Each plan is approved by the
owner before implementation begins and defines exact task file allowlists.

| # | Plan | Status | Link |
| --- | --- | --- | --- |
| 01 | Core + Nuxt UI v4 Adapter (layered npm package with subpath exports, EN/RU i18n, Vite playground, Playwright E2E, and consumer tarball smoke test) | approved, in progress | [01-vue-tables-core-and-nuxt-ui.md](01-vue-tables-core-and-nuxt-ui.md) |
| 02 | Advanced `shadcn-table` Features & Reka UI Adapter (row/column virtualization, row expanding/detail panels, grouping & aggregation, inline/row/modal/table editing, density toggle, global search, faceted filters, standalone `vue-tables/shadcn` adapter) | stub, not drafted | [02-shadcn-table-advanced-features.md](02-shadcn-table-advanced-features.md) |

## Plan 01 — one-paragraph summary

Package a reusable Vue 3 table engine into an unscoped, MIT-licensed npm
package named `vue-tables`. Separate all headless logic, types, pure utilities (`tableLayout`, `heatStep`, `columnFilter`),
built-in EN/RU i18n, and Vue 3 composables (`useDataTable`, `useTableLayout`,
`useColumnDrag`, `useColumnResize`, `useColumnFilters`, `useScrollCues`,
`useFitToWindow`, `useCrosshairHover`, `useTableI18n`) into `vue-tables/core`
with zero UI-library coupling. Provide a focused, component-split Nuxt UI v4
adapter under `vue-tables/nuxt-ui` (`DataTable`, `TableToolbar`,
`TableHeaderCell`, `TableColumnFilters`, `TableHeatLegend`, `TablePagination`,
`InPageFullscreen`, `heatCell`, `useHeatColumns`) and raw design tokens under
`vue-tables/styles.css`. Validate everything via Vitest unit/component tests,
an internal Vite playground with Playwright E2E checks (including zero vertical
CLS), and an isolated consumer tarball smoke test.
