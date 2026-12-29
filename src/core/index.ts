// UI-agnostic core barrel: types, pure utilities, built-in i18n, and composables.

export type {
  TableRowBase,
  TableSkeletonKind,
  TableMode,
  TablePinSide,
  TableSortItem,
  TablePaginationState,
  TableCellContext,
  TableColumnDef,
} from './types/table'
export { FIT_CONTENT } from './types/table'

export type { StorageLike, TableLayout, SlotBox } from './utils/tableLayout'
export {
  MIN_COLUMN_WIDTH,
  MAX_COLUMN_WIDTH,
  clampColumnWidth,
  browserStorage,
  readTableLayout,
  writeTableLayout,
  orderedIds,
  moveColumn,
  pinColumn,
  setColumnWidth,
  slotAt,
  previewShifts,
} from './utils/tableLayout'

export type { HeatPolarity, HeatTone, CountRank } from './utils/heatStep'
export {
  HEAT_STEPS,
  heatStep,
  heatTone,
  heatBackground,
  heatRange,
  countRanks,
} from './utils/heatStep'

export type { FilterKind, ColumnFilter } from './utils/columnFilter'
export { parseBound, isFilterActive, matchesFilter } from './utils/columnFilter'

export type { TableLocale, TableMessages } from './i18n/messages'
export {
  TABLE_LOCALES,
  tableMessages,
  enMessages,
  ukMessages,
  ruMessages,
  esMessages,
  deMessages,
  frMessages,
  ptMessages,
  itMessages,
  jaMessages,
  zhMessages,
  koMessages,
  formatMessage,
} from './i18n/messages'

export type {
  UseTableLayoutOptions,
  UseTableLayoutReturn,
} from './composables/useTableLayout'
export { useTableLayout } from './composables/useTableLayout'

export type {
  ColumnDragOptions,
  ColumnDragReturn,
} from './composables/useColumnDrag'
export { useColumnDrag } from './composables/useColumnDrag'

export type {
  ColumnResizeOptions,
  ColumnResizeReturn,
} from './composables/useColumnResize'
export { useColumnResize } from './composables/useColumnResize'

export type {
  ColumnFilterSource,
  UseColumnFiltersOptions,
  UseColumnFiltersReturn,
} from './composables/useColumnFilters'
export { useColumnFilters } from './composables/useColumnFilters'

export type { ScrollCues, UseScrollCuesOptions, UseScrollCuesReturn } from './composables/useScrollCues'
export { useScrollCues } from './composables/useScrollCues'

export type {
  UseFitToWindowOptions,
  UseFitToWindowReturn,
} from './composables/useFitToWindow'
export { MIN_FIT_HEIGHT, useFitToWindow } from './composables/useFitToWindow'

export type {
  UseCrosshairHoverOptions,
  UseCrosshairHoverReturn,
} from './composables/useCrosshairHover'
export { useCrosshairHover } from './composables/useCrosshairHover'

export type { TableI18nOptions, TableI18nContext } from './composables/useTableI18n'
export {
  TABLE_I18N_KEY,
  provideTableI18n,
  useTableI18n,
} from './composables/useTableI18n'

export type {
  UseDataTableOptions,
  UseDataTableReturn,
} from './composables/useDataTable'
export { useDataTable } from './composables/useDataTable'
