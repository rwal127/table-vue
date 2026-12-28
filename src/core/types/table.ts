import type { VNodeChild } from 'vue'
import type { FilterKind } from '../utils/columnFilter'
import type { CountRank } from '../utils/heatStep'

/** The minimum a row must provide: a stable key and an optional total-row flag. */
export interface TableRowBase {
  /** Unique among the rows. */
  key: string
  /** Marks the pinned summary row rather than a data row. */
  isTotal?: boolean
}

/** How a cell waits while its value loads. */
export type TableSkeletonKind =
  /** A name: shown while there is one, a bar of varying width before. */
  | 'name'
  /** Other text: shown while there is one, a bar before. */
  | 'text'
  /** A number: a short bar until it comes. */
  | 'number'
  /** A heat cell: its own tile until it comes. */
  | 'tile'
  /** Custom content: supplied by the adapter. */
  | 'custom'

/** Whether the table processes sorting/filtering in the browser or defers to the caller. */
export type TableMode = 'client' | 'server'

/** The side a column is pinned to, or false when unpinned. */
export type TablePinSide = 'left' | 'right' | false

/** One sorted column and its direction. */
export interface TableSortItem {
  id: string
  desc: boolean
}

/** The current pagination window. */
export interface TablePaginationState {
  page: number
  pageSize: number
  total: number
}

/** What a cell renderer needs to know of the table around it. */
export interface TableCellContext {
  /** The viewer set the column's width. */
  fixed: boolean
  /** The heat map is on, for the table and for this column. */
  heat: boolean
  /** The legend's colors switched off (their cells keep the numbers). */
  hiddenTones: ReadonlySet<number>
  /** Where the row stands in a rank column; null elsewhere and for the total row. */
  rank: CountRank | null
}

/** The contract a view uses to describe one table column. */
export interface TableColumnDef<Row extends TableRowBase> {
  id: string
  label: string
  /** Icon identifier shown beside the label. */
  icon?: string
  /** The icon's own color; muted otherwise. */
  color?: string | null
  /** What hovering the icon says. */
  iconTitle?: string
  /** Longer explanation of the column, shown behind an info hint after its name. */
  description?: string
  /** How a column filter reads the column. */
  filter?: FilterKind
  /** The value a column filter reads. */
  filterValue?: (row: Row) => string | number | null
  /** Whether the column can be sorted. */
  sortable?: boolean
  /** What the column sorts by, if not what the filter reads. */
  sortValue?: (row: Row) => string | number
  /**
   * A heatmap column: a `share` is colored by its percentage, a `rank` count
   * by where it stands among its column.
   */
  heat?: 'share' | 'rank'
  /** How the cell waits while its value loads. */
  skeleton?: TableSkeletonKind
  /** Stands in for columns the first data will name (a skeleton header). */
  placeholder?: boolean
  /** Renders the cell content. */
  cell?: (row: Row, context: TableCellContext) => VNodeChild
}

/**
 * The class a text cell takes at a set width: the content's own width stops
 * counting (inline-size containment), so the column can get narrower than it,
 * and the text ends in an ellipsis.
 */
export const FIT_CONTENT = 'block truncate [contain:inline-size]'
