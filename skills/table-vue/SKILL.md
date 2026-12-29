---
name: table-vue
description: Install and use table-vue, a reusable Vue 3 data table library built on TanStack Table v8 and Nuxt UI v4 with heatmaps, pinned totals, column layout persistence, filters, and in-page fullscreen. Use when a Vue 3 or Nuxt project needs a rich data table or already imports table-vue.
---

# table-vue

A layered Vue 3 data table npm package inspired by `shadcn-table` (a port of
`material-react-table`), built on **TanStack Table v8**, **VueUse**, and an
optional **Nuxt UI v4** adapter.

Subpath exports:

- `@sytrus/table-vue` — top-level barrel re-exporting `core` and `nuxt-ui`
- `@sytrus/table-vue/core` — UI-agnostic types, pure utilities, 11 built-in i18n locales, and composables (no `@nuxt/ui` required)
- `@sytrus/table-vue/nuxt-ui` — Nuxt UI v4 SFC components (`DataTable`, toolbar, header cell, filters, legend, pagination, fullscreen) plus `heatCell` and `useHeatColumns`
- `@sytrus/table-vue/styles.css` — raw CSS heat tokens (`--vt-heat-*` with `--heat-*` aliases), Tailwind v4 `@utility` classes (`locked-stripes`, `locked-stripes-soft`), and `@source "."` for automatic class scanning

## Install

Requirements: Vue `^3.5.0`, `@tanstack/vue-table` `^8.20.0`, `@vueuse/core` `^13.0.0 || ^14.0.0`. For the Nuxt UI adapter, also `@nuxt/ui` `^4.0.0` and Tailwind CSS `^4.0.0`.

```bash
# Full package with Nuxt UI v4 adapter
npm install @sytrus/table-vue vue @tanstack/vue-table @vueuse/core @nuxt/ui tailwindcss

# Headless core only (no @nuxt/ui required)
npm install @sytrus/table-vue vue @tanstack/vue-table @vueuse/core
```

GitHub install fallback (before or alongside npm):

```bash
npm install github:rwal127/table-vue
```

Plain Vite + Vue apps using `@nuxt/ui` can bundle icons offline instead of hitting `api.iconify.design`:

```bash
npm install @iconify/vue @iconify-json/heroicons @iconify-json/lucide
```

Register both collections with `addCollection()` from `@iconify/vue` before `app.mount()`.

## Setup

Import `@sytrus/table-vue/styles.css` from your Tailwind CSS v4 stylesheet. The emitted file includes `@source ".";`, so Tailwind scans the adapter bundle automatically without a manual `@source` line:

```css
@import "tailwindcss";
@import "@nuxt/ui";
@import "@sytrus/table-vue/styles.css";
```

Register the Nuxt UI Vue plugin in plain Vite apps (Nuxt projects get it via `@nuxt/ui` module):

```ts
import { createApp } from 'vue'
import ui from '@nuxt/ui/vue-plugin'
import App from './App.vue'

createApp(App).use(ui).mount('#app')
```

## Use

### Client table with share/rank heatmaps & pinned total

```vue
<script setup lang="ts">
import { computed } from 'vue'
import {
  DataTable,
  useHeatColumns,
} from '@sytrus/table-vue/nuxt-ui'
import type { TableColumnDef } from '@sytrus/table-vue/core'

interface MetricRow {
  key: string
  team: string
  sessions: number
  conversions: number
  isTotal?: boolean
}

const props = defineProps<{ rows: MetricRow[] }>()
const { formatNumber, shareColumn, rankColumn } = useHeatColumns<MetricRow>()

const columns: TableColumnDef<MetricRow>[] = [
  { id: 'team', label: 'Team', filter: 'text', sortable: true, filterValue: (r) => r.team },
  rankColumn({ id: 'sessions', label: 'Sessions', value: (r) => r.sessions }),
  shareColumn({
    id: 'conversion',
    label: 'Conversion',
    polarity: 'positive',
    count: (r) => r.conversions,
    share: (r) => (r.sessions > 0 ? Math.round((r.conversions / r.sessions) * 100) : null),
    title: (r) => `${formatNumber(r.conversions)} of ${formatNumber(r.sessions)}`,
  }),
]

const total = computed<MetricRow>(() => ({
  key: '__total__',
  team: 'Total',
  sessions: props.rows.reduce((sum, r) => sum + r.sessions, 0),
  conversions: props.rows.reduce((sum, r) => sum + r.conversions, 0),
  isTotal: true,
}))

function totalOf(filtered: MetricRow[], base: MetricRow): MetricRow {
  return {
    ...base,
    sessions: filtered.reduce((sum, r) => sum + r.sessions, 0),
    conversions: filtered.reduce((sum, r) => sum + r.conversions, 0),
  }
}
</script>

<template>
  <DataTable
    :columns="columns"
    :rows="rows"
    :total="total"
    :total-of="totalOf"
    :default-pin-left="['team']"
    layout-key="metrics-table"
    title="Metrics"
  />
</template>
```

### Server mode with row selection & pagination

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import { DataTable } from '@sytrus/table-vue/nuxt-ui'
import type { TableSortItem } from '@sytrus/table-vue/core'

const sorting = shallowRef<TableSortItem[]>([])
const page = shallowRef(1)
const rowSelection = shallowRef<Record<string, boolean>>({})
</script>

<template>
  <DataTable
    v-model:sorting="sorting"
    v-model:page="page"
    v-model:row-selection="rowSelection"
    mode="server"
    selectable
    :columns="columns"
    :rows="serverRows"
    :pagination="{ page, pageSize: 20, total: totalCount }"
    :default-pin-left="['name']"
    layout-key="users-server"
    @row-click="(row) => openDetails(row)"
  />
</template>
```

### Headless core only (`@sytrus/table-vue/core`)

```ts
import { useDataTable, type TableColumnDef } from '@sytrus/table-vue/core'

const dt = useDataTable({
  columns: () => columns,
  rows: () => rows.value,
  layoutKey: 'custom-table',
  defaultPinLeft: ['name'],
})
```

`dt` exposes `table` (TanStack Table v8 instance), `data`, `shownTotal`, `columnOrder`, `columnPinning`, `columnVisibility`, `columnFilters`, `hasHeat`, `heatEnabled`, `hiddenTones`, `ranks`, `saveLayout`, `resetLayout`, and `pin`.

## Rules

- Every row must implement `TableRowBase` with a unique `key: string`. Mark summary rows with `isTotal: true` and pass `totalOf` so client column filters recompute the pinned total row.
- Pass `layoutKey` to persist column order, pinning, hidden columns, widths, total-row visibility, and heat toggles in `localStorage`. Omit it (or pass `storage: null`) to disable persistence.
- Set `mode="server"` whenever sorting or pagination happens on a backend; `DataTable` sets `manualSorting` and `manualPagination` so rows are never mutated locally.
- Customize UI labels globally with `provideTableI18n({ locale, messages })` from `@sytrus/table-vue/core` or per table via `:locale` / `:messages` props. Built-in locales: `en`, `uk`, `ru`, `es`, `de`, `fr`, `pt`, `it`, `ja`, `zh`, `ko` (`TABLE_LOCALES`).
- Keep custom numeric/percent filters locale-friendly (`parseBound` handles comma decimals like `45,5`).
- Do not wrap `@sytrus/table-vue/core` in `@nuxt/ui` — core is strictly UI-agnostic.
- Never hardcode custom background overrides on pinned cells with translucent classes (`bg-default/75`); `DataTable` sets opaque inline `backgroundColor` on pinned `th`/`td` cells so scrolled content never bleeds through.

## Reference

- Showcase & live interactive examples: `https://lemonight.com/projects/table-vue`
- Standalone playground: `https://lemonight.com/table-vue-demo/`
- Repository: `https://github.com/rwal127/table-vue`
- Public API contract: `docs/api/00-overview.md`
- This skill hosted online: `https://lemonight.com/table-vue/SKILL.md`
