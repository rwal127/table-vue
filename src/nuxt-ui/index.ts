// Nuxt UI v4 adapter: focused primitives, heat cell helper, and column builders.

export type { HeatCellOptions } from './utils/heatCell'
export { heatCell } from './utils/heatCell'

export type {
  RankColumnOptions,
  ShareColumnOptions,
} from './composables/useHeatColumns'
export { useHeatColumns } from './composables/useHeatColumns'

export type { InPageFullscreenProps } from './components/InPageFullscreen.vue'
export { default as InPageFullscreen } from './components/InPageFullscreen.vue'
export { default as TableHeatLegend } from './components/TableHeatLegend.vue'
export type { TableColumnFiltersProps } from './components/TableColumnFilters.vue'
export { default as TableColumnFilters } from './components/TableColumnFilters.vue'
export type {
  TableHeaderCellProps,
  TableHeaderColumn,
} from './components/TableHeaderCell.vue'
export { default as TableHeaderCell } from './components/TableHeaderCell.vue'
export type {
  TableToolbarColumnItem,
  TableToolbarProps,
} from './components/TableToolbar.vue'
export { default as TableToolbar } from './components/TableToolbar.vue'
export type { TablePaginationProps } from './components/TablePagination.vue'
export { default as TablePagination } from './components/TablePagination.vue'
export type { DataTableProps } from './components/DataTable.vue'
export { default as DataTable } from './components/DataTable.vue'
