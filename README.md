<div align="center">

# table-vue

A full-featured, layered Vue 3 data table library built on TanStack Table v8 and Nuxt UI v4 — with heatmaps, pinned totals, column layout persistence, filters, and in-page fullscreen.

[![npm](https://img.shields.io/npm/v/%40sytrus%2Ftable-vue)](https://www.npmjs.com/package/@sytrus/table-vue)
[![License](https://img.shields.io/github/license/rwal127/table-vue)](LICENSE)
[![Stars](https://img.shields.io/github/stars/rwal127/table-vue?style=flat)](https://github.com/rwal127/table-vue/stargazers)
[![Vue 3](https://img.shields.io/badge/Vue-3.5+-42b883?logo=vue.js&logoColor=white)](https://vuejs.org)

[Live Demo & Docs](https://lemonight.com/projects/table-vue) · [Interactive Playground](https://lemonight.com/table-vue-demo/) · [API Reference](docs/api/00-overview.md) · [AI Skill](skills/table-vue/SKILL.md)

</div>

```bash
npm install @sytrus/table-vue vue @tanstack/vue-table @vueuse/core @nuxt/ui tailwindcss
```

A Vue 3 port inspired by [shadcn-table](https://github.com/anindosarker/shadcn-table), which is itself a port of [material-react-table](https://github.com/KevinVandy/material-react-table) by Kevin Vandy. Split into a UI-agnostic headless core (`@sytrus/table-vue/core`), an optional Nuxt UI v4 adapter (`@sytrus/table-vue/nuxt-ui`), and raw Tailwind CSS v4 tokens (`@sytrus/table-vue/styles.css`).

## Quick start

Full package with the Nuxt UI v4 adapter: the install command at the top of this page.

<details>
<summary>Core-only, GitHub install, and offline icons</summary>

Headless core only (no `@nuxt/ui` or Tailwind CSS required):

```bash
npm install @sytrus/table-vue vue @tanstack/vue-table @vueuse/core
```

Install directly from GitHub:

```bash
npm install github:rwal127/table-vue
```

Offline icons for plain Vite + Vue apps (prevents runtime requests to `api.iconify.design`):

```bash
npm install @iconify/vue @iconify-json/heroicons @iconify-json/lucide
```

```ts
import { addCollection } from '@iconify/vue'
import heroicons from '@iconify-json/heroicons/icons.json'
import lucide from '@iconify-json/lucide/icons.json'

addCollection(heroicons)
addCollection(lucide)
```

</details>

### 1. Styles (Tailwind CSS v4)

Import `@sytrus/table-vue/styles.css` in your main stylesheet. It includes `@source ".";`, so Tailwind CSS v4 scans the adapter classes automatically:

```css
@import "tailwindcss";
@import "@nuxt/ui";
@import "@sytrus/table-vue/styles.css";
```

### 2. Nuxt UI v4 adapter (`@sytrus/table-vue/nuxt-ui`)

Register Nuxt UI's Vue plugin (Nuxt apps receive it via the module):

```ts
// main.ts
import { createApp } from 'vue'
import ui from '@nuxt/ui/vue-plugin'
import App from './App.vue'

createApp(App).use(ui).mount('#app')
```

Render a heatmap table with a recomputed pinned total row:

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
  {
    id: 'team',
    label: 'Team',
    filter: 'text',
    sortable: true,
    filterValue: (row) => row.team,
  },
  rankColumn({
    id: 'sessions',
    label: 'Sessions',
    value: (row) => row.sessions,
  }),
  shareColumn({
    id: 'conversion',
    label: 'Conversion',
    polarity: 'positive',
    count: (row) => row.conversions,
    share: (row) =>
      row.sessions > 0
        ? Math.round((row.conversions / row.sessions) * 100)
        : null,
    title: (row) =>
      `${formatNumber(row.conversions)} of ${formatNumber(row.sessions)}`,
  }),
]

const total = computed<MetricRow>(() => ({
  key: '__total__',
  team: 'Total',
  sessions: props.rows.reduce((sum, row) => sum + row.sessions, 0),
  conversions: props.rows.reduce((sum, row) => sum + row.conversions, 0),
  isTotal: true,
}))

function totalOf(filtered: MetricRow[], base: MetricRow): MetricRow {
  return {
    ...base,
    sessions: filtered.reduce((sum, row) => sum + row.sessions, 0),
    conversions: filtered.reduce((sum, row) => sum + row.conversions, 0),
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

### 3. Server mode & row selection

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
    layout-key="directory-server"
    @row-click="(row) => openDetails(row)"
  />
</template>
```

### 4. Headless core (`@sytrus/table-vue/core`)

Use the headless engine without `@nuxt/ui`:

```ts
import {
  useDataTable,
  provideTableI18n,
  type TableColumnDef,
} from '@sytrus/table-vue/core'

provideTableI18n({ locale: 'ru' })

const dt = useDataTable({
  columns: () => columns,
  rows: () => rows.value,
  layoutKey: 'custom-table',
  defaultPinLeft: ['name'],
})
```

## Subpath exports

| Import | Purpose |
| --- | --- |
| `@sytrus/table-vue` | Top-level barrel re-exporting `core` and `nuxt-ui` |
| `@sytrus/table-vue/core` | UI-agnostic types, pure utilities (`tableLayout`, `heatStep`, `columnFilter`), 11 built-in i18n locales, and composables |
| `@sytrus/table-vue/nuxt-ui` | Nuxt UI v4 components (`DataTable`, `TableToolbar`, `TableHeaderCell`, `TableColumnFilters`, `TableHeatLegend`, `TablePagination`, `InPageFullscreen`), `heatCell`, and `useHeatColumns` |
| `@sytrus/table-vue/styles.css` | Raw CSS tokens (`--vt-heat-*` with `--heat-*` aliases), Tailwind v4 `@utility` classes (`locked-stripes`, `locked-stripes-soft`), and `@source "."` |

## Features

- **Columns:** drag to reorder (locked hatching on pinned columns), pointer-capture resize (48–640 px, double-click auto-fit), pin start/end/unpin, hide/show, layout reset, and `localStorage` persistence
- **Heatmaps:** 4-step share scales (`positive`, `negative`, `neutral` polarity) and zero-excluded tie-averaged count ranks with interactive legend switch, tone filters, and per-column toggles
- **Data & totals:** client sorting, text/number/percent filter chips (including comma decimals like `45,5`), and sticky pinned total rows recomputed via `totalOf`
- **Server mode & selection:** deferred sorting/pagination (`mode="server"`), left-pinned unmovable selection column with high-contrast hover rings, bulk counter, and `@row-click`
- **UX & loading:** frozen-pane scroll cues, hue-neutral crosshair hover, opaque pinned cells (zero horizontal scroll bleed-through), window-fitted height, in-page fullscreen with Escape focus restore, and CLS-free loading skeletons
- **i18n:** zero-dependency built-in dictionaries for 11 languages (`en`, `uk`, `ru`, `es`, `de`, `fr`, `pt`, `it`, `ja`, `zh`, `ko`) with `provideTableI18n` overrides and `:param` interpolation

## AI agents

Install the consumer skill directly:

```bash
npx skills add rwal127/table-vue
```

Also served at [https://lemonight.com/table-vue/SKILL.md](https://lemonight.com/table-vue/SKILL.md).

## Development

```bash
npm run dev        # Vite playground on http://127.0.0.1:5179
npm run quality    # typecheck + eslint + privacy check + vitest + build
npm run test:e2e   # Playwright E2E suite in headless Chromium
npm run build:demo # Standalone static demo into dist-demo/
```

## Lineage & License

MIT. A Vue 3 port inspired by [shadcn-table](https://github.com/anindosarker/shadcn-table) by Anindo Sarker (MIT), which is itself a port of [material-react-table](https://github.com/KevinVandy/material-react-table) by Kevin Vandy (MIT). Built on [TanStack Table](https://tanstack.com/table), [VueUse](https://vueuse.org), and [Nuxt UI](https://ui.nuxt.com).
