# Public API Overview — `@sytrus/table-vue`

Package: `@sytrus/table-vue` (`0.1.0`, ESM, MIT).

Status: Verified 2026-12-29 against the packed tarball (`npm pack` into an
isolated consumer project; `tsc --noEmit` and `vue-tsc --noEmit` passed with
imports from all three JavaScript subpaths and `@sytrus/table-vue/styles.css`
resolved to `dist/styles.css`).

## Entry points

| Export path | Types | Runtime | Requires |
| --- | --- | --- | --- |
| `@sytrus/table-vue` | `dist/index.d.ts` | `dist/index.js` | All peers including optional `@nuxt/ui` |
| `@sytrus/table-vue/core` | `dist/core/index.d.ts` | `dist/core/index.js` | `vue`, `@tanstack/vue-table`, `@vueuse/core` |
| `@sytrus/table-vue/nuxt-ui` | `dist/nuxt-ui/index.d.ts` | `dist/nuxt-ui/index.js` | Above plus `@nuxt/ui` v4 |
| `@sytrus/table-vue/styles.css` | n/a | `dist/styles.css` (raw CSS) | Tailwind CSS 4 for `@utility` rules |

The top-level `@sytrus/table-vue` barrel re-exports every symbol from
`@sytrus/table-vue/core` and `@sytrus/table-vue/nuxt-ui`.

## Peer dependencies

| Package | Range | Optional |
| --- | --- | --- |
| `vue` | `^3.5.0` | no |
| `@tanstack/vue-table` | `^8.20.0` | no |
| `@vueuse/core` | `^13.0.0` or `^14.0.0` | no |
| `@nuxt/ui` | `^4.0.0` | yes (required by `/nuxt-ui` and top-level barrel) |

Library build externalizes `vue`, `@tanstack/vue-table`, `@vueuse/core`, and
every `@nuxt/ui` subpath. `src/styles/tokens.css` is copied verbatim to
`dist/styles.css`.

## `@sytrus/table-vue/core` — types

| Type | Shape summary |
| --- | --- |
| `TableRowBase` | `key: string`; optional `isTotal?: boolean` |
| `TableMode` | `'client'` or `'server'` |
| `TablePinSide` | `'left'`, `'right'`, or `false` |
| `TableSkeletonKind` | `'name'`, `'text'`, `'number'`, `'tile'`, or `'custom'` |
| `TableSortItem` | `id: string`, `desc: boolean` |
| `TablePaginationState` | `page` (1-indexed), `pageSize`, `total` |
| `TableCellContext` | `fixed` (column width set), `heat` (heat on for table and column), `hiddenTones: ReadonlySet<number>`, `rank: CountRank \| null` |
| `TableColumnDef<Row>` | Column contract; see the field table below |
| `StorageLike` | `getItem(key)` and `setItem(key, value)` subset of Web Storage |
| `TableLayout` | Persisted layout: `hidden`, `order`, `left`, `right`, `widths`, `hideTotal`, `heat`, `heatOff`, `hiddenTones` |
| `SlotBox` | `id`, `left`, `right` header box in pixels |
| `HeatPolarity` | `'positive'`, `'negative'`, or `'neutral'` |
| `HeatTone` | `1`–`4` or `'neutral'` (`0` means no fill) |
| `CountRank` | `scale` (0–100), `below` (rows with less), `others` (other rows) |
| `FilterKind` | `'text'`, `'number'`, or `'percent'` |
| `ColumnFilter` | `id`, `kind`, `text`, `min`, `max` (bounds as typed) |
| `TableLocale` | `'en' \| 'uk' \| 'ru' \| 'es' \| 'de' \| 'fr' \| 'pt' \| 'it' \| 'ja' \| 'zh' \| 'ko'` |
| `TableMessages` | Flat message-key record (keys grouped under i18n below) |
| `TableI18nOptions` | `locale?` and `messages?` accepting values, refs, or getters |
| `TableI18nContext` | `locale: ComputedRef<TableLocale>`, `messages: ComputedRef<TableMessages>`, `t(key, params?)` |
| Composable types | Each composable exports its `Use*Options` / `Use*Return` pair; drag and resize export `ColumnDragOptions` / `ColumnDragReturn` and `ColumnResizeOptions` / `ColumnResizeReturn` |

### `TableColumnDef<Row>` fields

| Field | Required | Role |
| --- | --- | --- |
| `id` | yes | Unique column id and layout/storage key |
| `label` | yes | Header label |
| `icon` | no | Icon identifier rendered beside the label |
| `color` | no | Override icon color; muted otherwise |
| `iconTitle` | no | Tooltip text for the icon |
| `description` | no | Longer explanation shown behind an info hint |
| `filter` | no | Filter kind: `'text'`, `'number'`, or `'percent'` |
| `filterValue` | no | Value the filter and heat ranks read from a row |
| `sortable` | no | Enables sorting for the column |
| `sortValue` | no | Sort accessor when different from `filterValue` |
| `heat` | no | Heatmap kind: `'share'` (percentage steps) or `'rank'` (column rank) |
| `skeleton` | no | Waiting skeleton: `'name'`, `'text'`, `'number'`, `'tile'`, `'custom'` |
| `placeholder` | no | Marks a skeleton-only stand-in column |
| `cell` | no | Custom renderer `(row, TableCellContext) => VNodeChild` |

## `@sytrus/table-vue/core` — constants and pure utilities

| Symbol | Contract |
| --- | --- |
| `FIT_CONTENT` | Class string for a fixed-width text cell: truncation plus inline-size containment |
| `MIN_COLUMN_WIDTH` / `MAX_COLUMN_WIDTH` | `48` / `640` pixels |
| `MIN_FIT_HEIGHT` | `320` pixels minimum fitted table height |
| `HEAT_STEPS` | `4` |
| `TABLE_I18N_KEY` | Typed Vue injection key for the i18n context |
| `clampColumnWidth` | Rounds and clamps a width into `MIN_COLUMN_WIDTH`–`MAX_COLUMN_WIDTH` |
| `browserStorage` | Returns `window.localStorage` or `null` when unavailable or unreadable |
| `readTableLayout` | Reads layout JSON exception-safely from storage, merging missing fields over defaults |
| `writeTableLayout` | Writes layout JSON exception-safely; failures are ignored |
| `orderedIds` | Stored order first (filtered to known ids), then remaining ids in natural order, deduplicated |
| `moveColumn` | Returns a new order with `from` moved to `to`'s place |
| `pinColumn` | Returns `{ left, right }` with `id` pinned to the requested side or unpinned (`false`) |
| `setColumnWidth` | Returns new widths map with `id` clamped or removed when `width` is `null` |
| `slotAt` | Returns the id of the first box containing pixel `x`, or `null` |
| `previewShifts` | Returns per-header pixel shifts previewing the order a drop on `target` would give |
| `heatStep` | Steps a count/share into `0`–`4`; any positive count gets at least step 1; zero gets step 0 |
| `heatTone` | Maps step and polarity to a `HeatTone`; `'neutral'` returns `'neutral'`; step 0 stays `0` |
| `heatBackground` | Returns the CSS variable reference for a tone, or `undefined` for no fill |
| `heatRange` | Returns the `[from, to]` percentage range covered by a legend step |
| `countRanks` | Builds a rank function from a column's values, returning `CountRank` per value |
| `parseBound` | Parses a numeric bound, accepting comma decimals; blank or invalid is `null` |
| `isFilterActive` | True when a text filter has non-whitespace text or either range bound parses |
| `matchesFilter` | Case-insensitive substring match for text; inclusive open range for numbers/percentages |
| `TABLE_LOCALES` / `tableMessages` | Readonly list of the 11 built-in locale codes and map from `TableLocale` to `TableMessages` |
| `enMessages`, `ukMessages`, `ruMessages`, `esMessages`, `deMessages`, `frMessages`, `ptMessages`, `itMessages`, `jaMessages`, `zhMessages`, `koMessages` | Complete `TableMessages` dictionaries with identical key sets |
| `formatMessage` | Replaces `:name` placeholders; unknown placeholders remain unchanged |

## `@sytrus/table-vue/core` — composables

| Composable | Options | Returns |
| --- | --- | --- |
| `useTableLayout` | `key` (maybe getter; null/empty disables persistence), `defaults: TableLayout`, `storage?` (omitted uses localStorage; null disables) | `layout`, `save(changes?)`, `reset()`, `isModified` |
| `useColumnDrag` | `table`, `headers` element getters, `visualIds`, `movableIds`, `order`, `onReorder(order)`, `onStart()` | `draggedId`, `dragActive`, `shifts`, `startDrag(id, event)`, `endDrag()`, `onDragover(event)`, `onDrop(event)` |
| `useColumnResize` | `layout: Ref<TableLayout>`, `save(changes?)`, `onStart?()` | `resizingId`, `sized(id)`, `widthStyle(id)`, `startResize(id, event)`, `fitColumn(id)` |
| `useColumnFilters` | `columns` (map or array), `rows` | `filters`, `openId`, `active`, `filteredRows`, `open(id)`, `onMenuCloseAutoFocus(event)` |
| `useScrollCues` | `root` scrolling element getter | `cues` (`left`, `right`, `up`, `down`, `header`, `top`, `scrollbar`, `gutter`), `update()` |
| `useFitToWindow` | `box`, `above`, `enabled?`, `minHeight?` | `height` (`number \| null`), `fit()` |
| `useCrosshairHover` | `visualIds`, `rowIdAt(index)`, `disabled?` | `hoveredRowId`, `hoveredColumnId`, `onPointerOver(event)`, `clearHover()` |
| `useTableI18n` | `locale?`, `messages?` (maybe getters) | `locale`, `messages`, `t(key, params?)` |
| `provideTableI18n` | Same options; provides app-level defaults to descendants during setup | The created `TableI18nContext` |
| `useDataTable` | See options table below | See returns table below |

### `useDataTable` options

| Option | Type | Default / note |
| --- | --- | --- |
| `columns` | Maybe getter of `readonly TableColumnDef<Row>[]` | Required |
| `rows` | Maybe getter of `readonly Row[]` | Required |
| `total` | Maybe getter of `Row \| null \| undefined` | `null` |
| `totalOf` | `(filteredRows, total) => Row` | Recomputes pinned total while filters are active |
| `layoutKey` | Maybe getter of `string \| null \| undefined` | Omitted or null disables persistence |
| `storage` | `StorageLike \| null` | Omitted uses browser storage; null disables |
| `defaultLayout` | `Partial<TableLayout>` | Overrides default layout fields |
| `defaultPinLeft` / `defaultPinRight` | Maybe getter of `readonly string[]` | `[]` each |
| `mode` | Maybe getter of `TableMode` | `'client'` |
| `ready` | Maybe getter of `boolean` | `true` |
| `placeholderRows` | Maybe getter of `number` | `20` |
| `blankRow` | `(key: string) => Row` | Builds placeholder rows while not ready |
| `pagination` | Maybe getter of `TablePaginationState \| null` | 1-indexed `page` |
| `rowCount` | Maybe getter of `number \| undefined` | Total count for server pagination |
| `pageSize` | Maybe getter of `number \| undefined` | Fallback page size `10` |
| `sorting` / `initialSorting` | Maybe getter of `readonly TableSortItem[]` | Controlled / initial sorting |
| `rowSelection` / `initialRowSelection` | Maybe getter of `Record<string, boolean>` | Controlled / initial selection |
| `columnSizing` | Maybe getter of `Record<string, number>` | Measured widths for pinned offsets |
| `onSortingChange`, `onPaginationChange`, `onRowSelectionChange` | Callbacks | Notified on controlled state changes |

### `useDataTable` returns

`table` (TanStack Table instance), `tableColumns` (TanStack `ColumnDef[]`),
`data` (render rows including placeholder or pinned total row), `shownTotal`,
`rowPinning` (`{ top, bottom }`), `rowSelection`, `sorting`, `pagination`,
`layout`, `saveLayout(changes?)`, `resetLayout()`, `isLayoutModified`,
`allIds`, `visualIds`, `movableIds`, `columnOrder`, `columnPinning`,
`columnVisibility`, `hasHeat`, `heatEnabled`, `hiddenTones`, `ranks`,
`columnHeat(id)`, `setColumnHeat(id, on)`, `setColumnShown(id, shown)`,
`pin(id, side)`, `showAllColumns()`, and `columnFilters`.

## `@sytrus/table-vue/core` — internationalization contract

- Built-in locales (11): `'en'` (default), `'uk'`, `'ru'`, `'es'`, `'de'`, `'fr'`, `'pt'`, `'it'`, `'ja'`, `'zh'`, and `'ko'`; any other locale value resolves to `'en'`.
- `TableMessages` keys: columns menu (`columns`, `showAll`, `resetLayout`,
  `totalRow`); column menu (`sortAsc`, `sortDesc`, `filter`, `pinStart`,
  `pinEnd`, `unpin`, `fitWidth`, `hide`, `columnHeat`, `columnMenu`,
  `dragHint`, `resizeHint`, `fixed`); filters (`filterAny`, `filterContains`,
  `filterFrom`, `filterTo`, `filterRemove`, `filtersClear`); heat legend
  (`heatMap`, `heatWorse`, `heatBetter`, `heatToneTitle`, `rankHelp`,
  `rankTitle`); fullscreen (`fullscreen`, `fullscreenExit`, `close`);
  pagination (`paginationSummary`, `previousPage`, `nextPage`); selection
  (`selectRow`, `selectAll`); states (`empty`).
- Precedence: per-table `DataTable` `locale` / `messages` props over app-level
  `provideTableI18n` over built-in dictionaries. Partial message objects merge
  key-by-key over the active built-in dictionary.
- Placeholders use `:name` syntax; `formatMessage` leaves unknown placeholders
  unchanged.

## `@sytrus/table-vue/nuxt-ui` — exports

| Export | Kind | Summary |
| --- | --- | --- |
| `DataTable` | Generic SFC component | Unified composition shell; contract below |
| `TableToolbar` | SFC component | Columns menu, fullscreen toggle, filters, heat legend, slots |
| `TableHeaderCell` | SFC component | Header cell with drag, icon, sort, info hint, menu, locked overlay, resize handle |
| `TableColumnFilters` | SFC component | Active filter chips and text/number/percent popovers |
| `TableHeatLegend` | SFC component | Heat switch and interactive tone swatches |
| `TablePagination` | SFC component | Row-range summary and `UPagination` |
| `InPageFullscreen` | SFC component | In-tab fullscreen wrapper keeping content mounted |
| `heatCell` | Function | Builds a heatmap cell VNode |
| `useHeatColumns` | Composable | Returns `formatNumber`, `shareColumn`, `rankColumn` |
| `DataTableProps`, `TableHeaderCellProps`, `TableHeaderColumn`, `TableColumnFiltersProps`, `TableToolbarProps`, `TableToolbarColumnItem`, `TablePaginationProps`, `InPageFullscreenProps`, `HeatCellOptions`, `ShareColumnOptions`, `RankColumnOptions` | Types | Component and helper contracts |

### `DataTable` contract

`DataTableProps<Row extends TableRowBase = TableRowBase>`:

| Prop | Type | Default |
| --- | --- | --- |
| `columns` | `readonly TableColumnDef<Row>[]` | required |
| `rows` | `readonly Row[]` | required |
| `total` | `Row \| null` | `null` |
| `totalOf` | `(rows: Row[], total: Row) => Row` | undefined |
| `layoutKey` | `string \| null` | `null` (persistence off) |
| `storage` | `StorageLike \| null` | undefined (browser storage) |
| `mode` | `TableMode` | `'client'` |
| `ready` | `boolean` | `true` |
| `loading` | `boolean` | `false` |
| `placeholderRows` | `number` | `20` |
| `blankRow` | `(key: string) => Row` | undefined |
| `selectable` | `boolean` | `false` |
| `pagination` | `TablePaginationState \| null` | `null` |
| `defaultPinLeft` | `readonly string[]` | `[]` |
| `defaultPinRight` | `readonly string[]` | `[]` |
| `title` | `string` | undefined |
| `emptyText` | `string` | undefined (localized `empty`) |
| `fitToWindow` | `boolean` | `true` |
| `locale` | `TableLocale` | undefined (inherits provider) |
| `messages` | `Partial<TableMessages>` | undefined (inherits provider) |

| Kind | Name | Contract |
| --- | --- | --- |
| Model | `fullscreen` | Boolean; default `false` |
| Model | `rowSelection` | `Record<string, boolean>` keyed by row `key`; default `{}` |
| Model | `sorting` | `TableSortItem[]`; default `[]` |
| Model | `page` | 1-indexed number; default `1` |
| Emit | `row-click` | `(row: Row, event: MouseEvent)`; suppressed for total row and clicks inside buttons, links, inputs, or checkbox roles |
| Slot | `toolbar` | Custom controls at the start of the toolbar |
| Slot | `toolbar-end` | Custom controls before pagination at the end of the toolbar |
| Slot | `panel` | Content rendered below the toolbar |
| Slot | `fullscreen-start` | Left side of the fullscreen header bar |
| Slot | `fullscreen-center` | Center of the fullscreen header bar |
| Slot | `<columnId>-cell` | Custom cell renderer receiving `{ row, context: TableCellContext, value }` |
| Slot | `empty` | Custom empty-state content |

Behavioral contracts: the selection column uses id `__select__`, is pinned
left, cannot move or hide, and its header checkbox toggles the current page.
The pinned total row stays sticky under the header; client column filters
recompute it through `totalOf`. Server mode sets `manualSorting` and
`manualPagination` so rows are never sorted or sliced locally.

### Adapter component contracts

| Component | Props | Models | Emits / slots |
| --- | --- | --- | --- |
| `InPageFullscreen` | `title?` | `open` (default `false`) | Slots `start`, `center`; Esc closes dismissable layers first, then exits and restores focus |
| `TableHeatLegend` | none | `enabled` (required), `hidden: ReadonlySet<number>` (required) | Tone buttons expose `aria-pressed`; group labeled with localized `heatMap` |
| `TableColumnFilters` | `labels: Readonly<Record<string, string>>` | `filters: ColumnFilter[]` (required), `openId: string \| null` (required) | Renders chips and popovers; no extra emits |
| `TableHeaderCell` | `column: TableHeaderColumn`; optional `sorted` (`false`, `'asc'`, `'desc'`), `filtered`, `pinned`, `fixed`, `resizing`, `dragActive`, `heatChecked`, `heatDisabled`, `filterable` (default `true`) | none | Emits `sort(multi, desc?)`, `filter`, `pin(side)`, `fitWidth`, `toggleHeat(checked)`, `hide`, `dragStart(event)`, `dragEnd`, `resizeStart(event)`, `menuCloseAutoFocus(event)` |
| `TableToolbar` | `columns: TableToolbarColumnItem[]`, `hiddenIds: string[]`; optional `hasTotal`, `hideTotal`, `isLayoutModified`, `hasHeat`, `labels` | `fullscreen` (default `false`), `filters` (required), `openFilterId` (required), `heatEnabled` (required), `hiddenTones` (required) | Emits `toggleTotal(shown)`, `toggleColumn(id, shown)`, `showAll`, `resetLayout`; slots `toolbar`, `toolbar-end`, `panel` |
| `TablePagination` | `page`, `pageSize`, `total` | none | Emits `update:page(page)` |
| `DataTable` | Full table above | Full table above | Full table above |

### Heat helpers

| Helper | Contract |
| --- | --- |
| `heatCell(options: HeatCellOptions)` | Returns a VNode with count, optional share (hidden in narrow `@container` via `@max-[5rem]:hidden`), tint from `heatStep`/`heatTone`/`heatBackground`, polarity and hidden-tone suppression, hover title, tabular numerals. Options: `count`, `countLabel`, `share`, `polarity`, `fixed`, `heat`, `hiddenTones`, optional `showShare`, `title` |
| `useHeatColumns<Row>()` | Returns `formatNumber(value)`, `shareColumn(options: ShareColumnOptions<Row>)`, `rankColumn(options: RankColumnOptions<Row>)` |
| `shareColumn` options | `id`, `label`, `polarity`, `count(row)`, `share(row)`, `title(row)`; optional `icon`, `description`, `color`, `iconTitle`, `placeholder`, `sortable` (default `true`). Sets `filter: 'percent'`, `heat: 'share'`, `skeleton: 'tile'`, `filterValue: share ?? 0`, `sortValue: count` |
| `rankColumn` options | `id`, `label`, `value(row): number \| null`; optional `icon`, `description`, `color`, `iconTitle`, `placeholder`, `sortable` (default `true`). Sets `filter: 'number'`, `heat: 'rank'`, `skeleton: 'tile'`, `filterValue: value`; `null` values render an em dash placeholder cell |

## Styling API (`@sytrus/table-vue/styles.css`)

Raw CSS entry; import from a Tailwind CSS v4 stylesheet so the `@utility`
definitions are expanded by the consumer build.

| Token | Role | Compatibility alias |
| --- | --- | --- |
| `--vt-heat-1` | Lowest / worst step tint (red, 25% light / 28% dark mix) | `--heat-1` |
| `--vt-heat-2` | Low-mid step tint (orange) | `--heat-2` |
| `--vt-heat-3` | High-mid step tint (yellow) | `--heat-3` |
| `--vt-heat-4` | Highest / best step tint (green) | `--heat-4` |
| `--vt-heat-neutral` | Neutral polarity cell tint (grey, 12% light / 14% dark mix) | `--heat-neutral` |
| `--vt-heat-text` | Foreground text color on tinted heat cells (`--color-neutral-900` light, `#fff` dark) | `--heat-text` |

| Utility | Role |
| --- | --- |
| `locked-stripes` | Opaque hatched background for pinned/immovable header cells |
| `locked-stripes-soft` | Translucent hatching layered over pinned body cells so values remain readable |

Tokens resolve Tailwind palette variables (`--color-red-500`, `--color-orange-500`,
`--color-yellow-400`, `--color-green-500`, `--color-neutral-500`,
`--color-neutral-400`, `--color-neutral-900`) and the utilities reference Nuxt
UI theme variables (`--ui-bg`, `--ui-bg-elevated`, `--ui-text-muted`). `:root`
defines light values and `.dark` overrides them.
