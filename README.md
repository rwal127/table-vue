# vue-tables

Reusable Vue 3 data table components and composables inspired by `shadcn-table`.
It brings spreadsheet-grade table ergonomics to any Vue 3 app through an
explicit, layered subpath API:

- **Column layout** — drag to reorder, pointer-capture resize (48–640 px,
  double-click to fit content), pin to start/end, hide/show, and optionally
  reset the layout. Layouts can persist per browser under a storage key.
- **Heatmaps** — share columns tint cells in four 25-point steps obeying
  `positive`, `negative`, or `neutral` polarity; rank columns compare counts
  across rows. Numbers stay readable alongside color, and a legend switch,
  tone toggles, and per-column toggles control tint without hiding values.
- **Client column filters** — text, numeric range, and percent range chips with
  a focus-safe popover handoff and stale-filter pruning.
- **Pinned total row** — a sticky summary row kept under the header and
  recomputed from filtered rows through `totalOf`.
- **Frozen-pane scroll cues** — edge fades and divider lines appear only where
  hidden overflow exists.
- **Crosshair hover** — hue-neutral row/column highlight, intensified at the
  intersection and suppressed during drag or resize.
- **Fitted height & in-page fullscreen** — table height fits its scrollable
  container; fullscreen expands over the browser tab while preserving mounted
  state, with Esc handling and focus return.
- **CLS-free skeletons** — placeholder rows and columns hold the table's height
  before data arrives; loading swaps values in place with zero vertical shift.
- **Client or server modes** — client sorting/filtering/pagination or deferred
  server mode with controlled sorting, pagination, and row selection.
- **Built-in i18n** — zero-dependency English and Russian dictionaries with
  `provideTableI18n` overrides and `:param` interpolation.
- **Layered packages** — UI-agnostic `vue-tables/core`, a Nuxt UI v4 adapter in
  `vue-tables/nuxt-ui`, and raw design tokens in `vue-tables/styles.css`.

## Requirements

- Vue `^3.5.0`
- `@tanstack/vue-table` `^8.20.0`
- `@vueuse/core` `^13.0.0 || ^14.0.0`
- `@nuxt/ui` `^4.0.0` — optional peer dependency, required only for
  `vue-tables/nuxt-ui` and the top-level `vue-tables` barrel
- Tailwind CSS 4 — required by the Nuxt UI adapter and `styles.css` utilities

## Installation

```bash
npm install vue-tables vue @tanstack/vue-table @vueuse/core
```

For the Nuxt UI v4 adapter, also install its peer dependencies:

```bash
npm install @nuxt/ui tailwindcss
```

## Subpath exports

| Import | Purpose |
| --- | --- |
| `vue-tables` | Convenience barrel re-exporting the public `core` and `nuxt-ui` surfaces |
| `vue-tables/core` | UI-agnostic types, pure utilities, EN/RU i18n messages, and composables (no `@nuxt/ui` requirement) |
| `vue-tables/nuxt-ui` | Nuxt UI v4 adapter components (`DataTable`, toolbar, header cell, filters, legend, pagination, fullscreen) plus `heatCell` and `useHeatColumns` |
| `vue-tables/styles.css` | Raw CSS custom properties (`--vt-heat-*` with `--heat-*` aliases) and Tailwind v4 `@utility` classes (`locked-stripes`, `locked-stripes-soft`) |

## Quick start

### 1. Styles

Import the raw tokens from a Tailwind CSS v4 stylesheet. The `@utility` rules
in `vue-tables/styles.css` are evaluated by your Tailwind build, and `@source`
lets Tailwind scan the adapter bundle's class names:

```css
@import "tailwindcss";
@import "@nuxt/ui";
@import "vue-tables/styles.css";
@source "../node_modules/vue-tables/dist";
```

Adjust the `@source` relative path to match where your stylesheet lives. The
tokens reference Tailwind's color palette (`--color-*`) and Nuxt UI's theme
variables (`--ui-bg`, `--ui-bg-elevated`, `--ui-text-muted`), so both themes
work in light and dark mode.

For a `core`-only app, `vue-tables/styles.css` is optional unless you render the
heat tokens or utility classes yourself.

### 2. Nuxt UI adapter (`vue-tables/nuxt-ui`)

Register Nuxt UI's Vue plugin and Tailwind Vite plugin in your app as usual:

```ts
// main.ts
import { createApp } from 'vue'
import ui from '@nuxt/ui/vue-plugin'
import App from './App.vue'

createApp(App).use(ui).mount('#app')
```

Then compose a `DataTable` with your typed columns. `useHeatColumns` builds
share/rank columns for you:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import {
  DataTable,
  useHeatColumns,
  type TableColumnDef,
} from 'vue-tables/nuxt-ui'

interface MetricRow {
  key: string
  team: string
  sessions: number
  conversions: number
  isTotal?: boolean
}

const props = defineProps<{ rows: MetricRow[] }>()

const { shareColumn, rankColumn } = useHeatColumns<MetricRow>()

const columns = computed<TableColumnDef<MetricRow>[]>(() => [
  {
    id: 'team',
    label: 'Team',
    icon: 'i-lucide-users',
    filter: 'text',
    filterValue: (row) => row.team,
    sortable: true,
    skeleton: 'name',
  },
  rankColumn({
    id: 'sessions',
    label: 'Sessions',
    value: (row) => row.sessions,
  }),
  shareColumn({
    id: 'conversion',
    label: 'Goal completion',
    polarity: 'positive',
    count: (row) => row.conversions,
    share: (row) =>
      row.sessions > 0
        ? Math.round((row.conversions / row.sessions) * 100)
        : 0,
    title: (row) => `Goal completion · ${row.conversions} of ${row.sessions}`,
  }),
])

const totalOf = (rows: MetricRow[]): MetricRow => {
  const sessions = rows.reduce((sum, row) => sum + row.sessions, 0)
  const conversions = rows.reduce((sum, row) => sum + row.conversions, 0)

  return {
    key: '__total__',
    team: 'Total',
    sessions,
    conversions,
    isTotal: true,
  }
}
</script>

<template>
  <DataTable
    :columns="columns"
    :rows="rows"
    :total="totalOf(props.rows)"
    :total-of="totalOf"
    layout-key="metrics-table"
    :default-pin-left="['team']"
    title="Metrics"
  />
</template>
```

#### `DataTable` props, models, emits & slots

| Kind | Name | Behavior |
| --- | --- | --- |
| Prop | `columns` | `TableColumnDef<Row>[]` column definitions |
| Prop | `rows` | Row objects (`key` required; optional `isTotal`) |
| Prop | `total` | Optional pinned summary row (default `null`) |
| Prop | `totalOf` | Recomputes the summary row from filtered rows |
| Prop | `layoutKey` | Browser storage key for the layout; omitted/`null` disables persistence |
| Prop | `storage` | Optional custom `StorageLike` adapter; `null` disables storage |
| Prop | `mode` | `'client'` (default) or `'server'` |
| Prop | `ready` | `false` renders placeholder rows that hold the table height (default `true`) |
| Prop | `loading` | Swaps numeric/tile cells to skeletons without layout shift (default `false`) |
| Prop | `placeholderRows` | Placeholder row count while not ready (default `20`) |
| Prop | `blankRow` | Builds a placeholder row for a generated key |
| Prop | `selectable` | Adds an unmovable left-pinned checkbox column (default `false`) |
| Prop | `pagination` | Optional `{ page, pageSize, total }` config; `page` is 1-indexed |
| Prop | `defaultPinLeft` / `defaultPinRight` | Initial pinned column IDs when no layout is stored |
| Prop | `title` | Heading shown in the fullscreen top bar |
| Prop | `emptyText` | Overrides the localized empty state |
| Prop | `fitToWindow` | Fits the table height to its scroll container (default `true`) |
| Prop | `locale` | Per-table locale override (`'en'` or `'ru'`) |
| Prop | `messages` | Per-table partial message overrides |
| Model | `fullscreen` | `v-model:fullscreen` — in-page fullscreen boolean |
| Model | `rowSelection` | `v-model:row-selection` — `Record<string, boolean>` keyed by row `key` |
| Model | `sorting` | `v-model:sorting` — `TableSortItem[]` |
| Model | `page` | `v-model:page` — 1-indexed current page |
| Emit | `row-click` | `(row, event)` on data-row click; ignored on total row and interactive controls |
| Slot | `#toolbar`, `#toolbar-end`, `#panel` | Custom toolbar content and a panel below the toolbar |
| Slot | `#fullscreen-start`, `#fullscreen-center` | Fullscreen header bar controls |
| Slot | `#<columnId>-cell` | Custom cell override receiving `{ row, context, value }` |
| Slot | `#empty` | Custom empty state |

#### Column definitions

| Field | Purpose |
| --- | --- |
| `id`, `label` | Required identity and header text |
| `icon`, `color`, `iconTitle`, `description` | Header icon, optional color, icon tooltip, and info hint |
| `filter`, `filterValue` | Filter kind (`'text'`, `'number'`, or `'percent'`) and the value it reads |
| `sortable`, `sortValue` | Sortability and optional sort accessor (defaults to `filterValue`) |
| `heat` | `'share'` or `'rank'` heatmap column |
| `skeleton` | Loading placeholder kind: `'name'`, `'text'`, `'number'`, `'tile'`, or `'custom'` |
| `placeholder` | Stand-in column for skeletons before real columns arrive |
| `cell` | Custom cell renderer `(row, context) => VNodeChild` |

### 3. Core only (`vue-tables/core`)

`useDataTable` wires `@tanstack/vue-table` v8 with persisted layout, pinning,
visibility, client filters, rank maps, the pinned total, selection, sorting,
pagination, and client/server modes. Render `dt.table` with any UI you like:

```ts
import {
  useDataTable,
  type TableColumnDef,
  type TableRowBase,
} from 'vue-tables/core'

interface ScoreRow extends TableRowBase {
  name: string
  score: number
}

const columns: TableColumnDef<ScoreRow>[] = [
  {
    id: 'name',
    label: 'Name',
    filter: 'text',
    filterValue: (row) => row.name,
    sortable: true,
  },
  {
    id: 'score',
    label: 'Score',
    filter: 'number',
    filterValue: (row) => row.score,
    sortable: true,
  },
]

const dt = useDataTable<ScoreRow>({
  columns: () => columns,
  rows: () => rows,
  layoutKey: 'scores-table',
  mode: 'client',
})

// dt.table          — TanStack Table instance
// dt.tableColumns   — TanStack ColumnDef[]
// dt.data           — filtered/placeholder/render rows
// dt.layout         — persisted layout state
// dt.saveLayout / dt.resetLayout / dt.pin / dt.setColumnShown / ...
```

`vue-tables/core` also exports the pure building blocks used by the adapter:
table layout persistence and drag math (`readTableLayout`, `writeTableLayout`,
`orderedIds`, `moveColumn`, `pinColumn`, `setColumnWidth`, `clampColumnWidth`,
`slotAt`, `previewShifts`, `browserStorage`), heatmap math (`heatStep`,
`heatTone`, `heatBackground`, `heatRange`, `countRanks`), filter parsing
(`parseBound`, `isFilterActive`, `matchesFilter`), i18n dictionaries
(`enMessages`, `ruMessages`, `formatMessage`), and all nine composables
(`useDataTable`, `useTableLayout`, `useColumnDrag`, `useColumnResize`,
`useColumnFilters`, `useScrollCues`, `useFitToWindow`, `useCrosshairHover`,
`useTableI18n`, plus `provideTableI18n`).

### 4. Internationalization

English (`'en'`) is the default locale; Russian (`'ru'`) is built in. Provide
app-level defaults with `provideTableI18n` — the locale and messages accept
plain values, refs, or getters:

```ts
import { shallowRef } from 'vue'
import { provideTableI18n } from 'vue-tables/core'

const locale = shallowRef<'en' | 'ru'>('en')

provideTableI18n({
  locale,
  messages: {
    empty: 'Nothing to show yet.',
  },
})
```

Partial `messages` merge over the active locale's built-in dictionary. Each
`DataTable` also accepts `locale` and `messages` props that override the
app-level provider for that table. Templates support `:param` placeholders
interpolated through `formatMessage(template, params)`.

## Local development

```bash
npm install
npm run dev        # Vite playground at http://127.0.0.1:5179
npm run quality    # typecheck + lint + Vitest + library build
npm run test:e2e   # Playwright headless Chromium against playground/
npm pack --dry-run # inspect the published tarball contents
```

The playground under `playground/` contains two demos — an Analytics Heatmap
table (share/rank heatmaps, pinned total, filters, skeletons, fullscreen) and a
Server Table (server sorting/pagination, selection, bulk actions, layout
controls) — plus Light/Dark and EN/RU toggles. It consumes source directly and
is excluded from the published tarball.

## License

MIT © rwal127
