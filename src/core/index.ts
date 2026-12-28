// UI-agnostic core barrel: types, pure utilities, and built-in i18n.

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
export { enMessages, ruMessages, formatMessage } from './i18n/messages'
