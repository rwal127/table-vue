import {
  computed,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type ShallowRef,
  type WritableComputedRef,
} from 'vue'
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useVueTable,
  type CellContext,
  type ColumnDef,
  type PaginationState,
  type RowSelectionState,
  type SortingFn,
  type SortingState,
  type Table,
  type Updater,
} from '@tanstack/vue-table'
import type {
  TableColumnDef,
  TableMode,
  TablePaginationState,
  TablePinSide,
  TableRowBase,
  TableSortItem,
} from '../types/table'
import {
  orderedIds,
  pinColumn,
  type StorageLike,
  type TableLayout,
} from '../utils/tableLayout'
import { countRanks, type CountRank } from '../utils/heatStep'
import { useTableLayout } from './useTableLayout'
import { useColumnFilters, type UseColumnFiltersReturn } from './useColumnFilters'

const PLACEHOLDER_ROWS = 20

export interface UseDataTableOptions<Row extends TableRowBase> {
  columns: MaybeRefOrGetter<readonly TableColumnDef<Row>[]>
  rows: MaybeRefOrGetter<readonly Row[]>
  /** Optional summary row pinned on top. */
  total?: MaybeRefOrGetter<Row | null | undefined>
  /** Recomputes the summary row from the rows a client column filter leaves. */
  totalOf?: (rows: Row[], total: Row) => Row
  /** Browser storage key for the layout; null/omitted disables persistence. */
  layoutKey?: MaybeRefOrGetter<string | null | undefined>
  /** Custom storage adapter. Omitted uses browser localStorage; null disables it. */
  storage?: StorageLike | null
  /** Partial overrides applied on top of the default empty layout. */
  defaultLayout?: Partial<TableLayout>
  /** Initial left-pinned column ids when no layout is stored. */
  defaultPinLeft?: MaybeRefOrGetter<readonly string[]>
  /** Initial right-pinned column ids when no layout is stored. */
  defaultPinRight?: MaybeRefOrGetter<readonly string[]>
  /** Client mode filters/sorts/paginates locally; server mode defers sorting and pagination. */
  mode?: MaybeRefOrGetter<TableMode>
  /** False before first data arrives: placeholder rows hold the table's height. */
  ready?: MaybeRefOrGetter<boolean>
  /** Placeholder row count while `ready` is false. */
  placeholderRows?: MaybeRefOrGetter<number>
  /** Builds a placeholder row for `key`. */
  blankRow?: (key: string) => Row
  /** Optional pagination configuration; `page` is 1-indexed. */
  pagination?: MaybeRefOrGetter<TablePaginationState | null | undefined>
  /** Total row count for server pagination when `pagination.total` is absent. */
  rowCount?: MaybeRefOrGetter<number | undefined>
  /** Initial page size when no `pagination.pageSize` is supplied. */
  pageSize?: MaybeRefOrGetter<number | undefined>
  /** Controlled sorting state. */
  sorting?: MaybeRefOrGetter<readonly TableSortItem[] | undefined>
  /** Initial sorting state when uncontrolled. */
  initialSorting?: MaybeRefOrGetter<readonly TableSortItem[] | undefined>
  /** Controlled row selection state. */
  rowSelection?: MaybeRefOrGetter<Record<string, boolean> | undefined>
  /** Initial row selection state when uncontrolled. */
  initialRowSelection?: MaybeRefOrGetter<Record<string, boolean> | undefined>
  /** Measured column widths passed to TanStack for pinned offsets. */
  columnSizing?: MaybeRefOrGetter<Record<string, number> | undefined>
  onSortingChange?: (sorting: TableSortItem[]) => void
  onPaginationChange?: (pagination: PaginationState) => void
  onRowSelectionChange?: (selection: Record<string, boolean>) => void
}

export interface UseDataTableReturn<Row extends TableRowBase> {
  table: Table<Row>
  tableColumns: ComputedRef<ColumnDef<Row, unknown>[]>
  data: ComputedRef<Row[]>
  shownTotal: ComputedRef<Row | null>
  rowPinning: ComputedRef<{ top: string[]; bottom: string[] }>
  rowSelection: ShallowRef<Record<string, boolean>>
  sorting: ShallowRef<TableSortItem[]>
  pagination: ShallowRef<PaginationState>
  layout: ShallowRef<TableLayout>
  saveLayout: (changes?: Partial<TableLayout>) => void
  resetLayout: () => void
  isLayoutModified: ComputedRef<boolean>
  allIds: ComputedRef<string[]>
  visualIds: ComputedRef<string[]>
  movableIds: ComputedRef<string[]>
  columnOrder: ComputedRef<string[]>
  columnPinning: ComputedRef<{ left: string[]; right: string[] }>
  columnVisibility: ComputedRef<Record<string, boolean>>
  hasHeat: ComputedRef<boolean>
  heatEnabled: WritableComputedRef<boolean>
  hiddenTones: WritableComputedRef<ReadonlySet<number>>
  ranks: ComputedRef<Map<string, (value: number) => CountRank>>
  columnHeat: (id: string) => boolean
  setColumnHeat: (id: string, on: boolean) => void
  setColumnShown: (id: string, shown: boolean) => void
  pin: (id: string, side: TablePinSide) => void
  showAllColumns: () => void
  columnFilters: UseColumnFiltersReturn<Row>
}

function buildDefaultLayout<Row extends TableRowBase>(
  options: UseDataTableOptions<Row>,
): TableLayout {
  const base: TableLayout = {
    hidden: [],
    order: [],
    left: [...(options.defaultPinLeft !== undefined ? toValue(options.defaultPinLeft) : [])],
    right: [...(options.defaultPinRight !== undefined ? toValue(options.defaultPinRight) : [])],
    widths: {},
    hideTotal: false,
    heat: true,
    heatOff: [],
    hiddenTones: [],
  }
  const extra = options.defaultLayout

  if (extra === undefined) {
    return base
  }

  return {
    hidden: extra.hidden !== undefined ? [...extra.hidden] : base.hidden,
    order: extra.order !== undefined ? [...extra.order] : base.order,
    left: extra.left !== undefined ? [...extra.left] : base.left,
    right: extra.right !== undefined ? [...extra.right] : base.right,
    widths: extra.widths !== undefined ? { ...extra.widths } : base.widths,
    hideTotal: extra.hideTotal ?? base.hideTotal,
    heat: extra.heat ?? base.heat,
    heatOff: extra.heatOff !== undefined ? [...extra.heatOff] : base.heatOff,
    hiddenTones:
      extra.hiddenTones !== undefined ? [...extra.hiddenTones] : base.hiddenTones,
  }
}

/**
 * Headless table orchestrator backed by `@tanstack/vue-table` v8. Wires
 * TanStack's row models with persisted layout (order, pinning, visibility),
 * client column filters, heatmap rank maps over all rows, an optional pinned
 * top total row recomputed through `totalOf` when filters are active, row
 * selection, sorting, pagination, and client/server modes. Server mode sets
 * `manualSorting` and `manualPagination` so rows are never sorted or sliced
 * client-side.
 */
export function useDataTable<Row extends TableRowBase>(
  options: UseDataTableOptions<Row>,
): UseDataTableReturn<Row> {
  const defaults = buildDefaultLayout(options)
  const {
    layout,
    save: saveLayout,
    reset: resetLayout,
    isModified: isLayoutModified,
  } = useTableLayout({
    key: () => {
      if (options.layoutKey === undefined) {
        return null
      }

      return toValue(options.layoutKey) ?? null
    },
    defaults,
    storage: options.storage,
  })

  const columnFilters = useColumnFilters<Row>({
    columns: () => toValue(options.columns),
    rows: () => toValue(options.rows),
  })

  const mode = computed<TableMode>(() => toValue(options.mode ?? 'client'))
  const ready = computed(() => toValue(options.ready ?? true))

  const allIds = computed(() => toValue(options.columns).map((column) => column.id))
  const columnOrder = computed(() => orderedIds(allIds.value, layout.value.order))
  const columnPinning = computed(() => ({
    left: layout.value.left,
    right: layout.value.right,
  }))
  const columnVisibility = computed<Record<string, boolean>>(() =>
    Object.fromEntries(layout.value.hidden.map((id) => [id, false])),
  )

  const visualIds = computed(() => {
    const shown = (id: string): boolean =>
      allIds.value.includes(id) && !layout.value.hidden.includes(id)
    const left = layout.value.left.filter(shown)
    const right = layout.value.right.filter(shown)
    const center = columnOrder.value.filter(
      (id) => shown(id) && !left.includes(id) && !right.includes(id),
    )

    return [...left, ...center, ...right]
  })

  const movableIds = computed(() =>
    visualIds.value.filter(
      (id) => !layout.value.left.includes(id) && !layout.value.right.includes(id),
    ),
  )

  const hasHeat = computed(() =>
    toValue(options.columns).some(
      (column) => column.heat !== undefined && column.placeholder !== true,
    ),
  )

  const heatEnabled = computed<boolean>({
    get: () => layout.value.heat,
    set: (on) => saveLayout({ heat: on }),
  })

  const hiddenTones = computed<ReadonlySet<number>>({
    get: () => new Set(layout.value.hiddenTones),
    set: (tones) =>
      saveLayout({ hiddenTones: [...tones].sort((a, b) => a - b) }),
  })

  function columnHeat(id: string): boolean {
    return layout.value.heat && !layout.value.heatOff.includes(id)
  }

  function setColumnHeat(id: string, on: boolean): void {
    saveLayout({
      heatOff: on
        ? layout.value.heatOff.filter((off) => off !== id)
        : [...new Set([...layout.value.heatOff, id])],
    })
  }

  function setColumnShown(id: string, shown: boolean): void {
    saveLayout({
      hidden: shown
        ? layout.value.hidden.filter((hidden) => hidden !== id)
        : [...new Set([...layout.value.hidden, id])],
    })
  }

  function pin(id: string, side: TablePinSide): void {
    saveLayout(pinColumn(layout.value, id, side))
  }

  function showAllColumns(): void {
    saveLayout({
      hidden: layout.value.hidden.filter((id) => !allIds.value.includes(id)),
    })
  }

  // Where each row's count stands in a rank column, from all the source rows:
  // a column filter narrows what shows, not what a row is compared with.
  const ranks = computed(() => {
    const rows = toValue(options.rows)

    return new Map<string, (value: number) => CountRank>(
      toValue(options.columns)
        .filter((column) => column.heat === 'rank')
        .map((column) => [
          column.id,
          countRanks(rows.map((row) => Number(column.filterValue?.(row) ?? 0))),
        ]),
    )
  })

  const shownTotal = computed<Row | null>(() => {
    const total = options.total === undefined ? null : (toValue(options.total) ?? null)

    if (total === null || layout.value.hideTotal) {
      return null
    }

    if (
      columnFilters.active.value.length === 0 ||
      options.totalOf === undefined
    ) {
      return total
    }

    return options.totalOf(columnFilters.filteredRows.value, total)
  })

  const data = computed<Row[]>(() => {
    if (!ready.value) {
      if (options.blankRow === undefined) {
        return []
      }

      const count = Math.max(
        0,
        Math.floor(toValue(options.placeholderRows ?? PLACEHOLDER_ROWS)),
      )

      return Array.from({ length: count }, (_, index) =>
        options.blankRow?.(`placeholder:${index}`) as Row,
      )
    }

    const filtered = columnFilters.filteredRows.value

    if (filtered.length === 0) {
      return []
    }

    const total = shownTotal.value

    return total === null ? [...filtered] : [total, ...filtered]
  })

  const rowPinning = computed(() => ({
    top:
      ready.value && shownTotal.value !== null && data.value.length > 0
        ? [shownTotal.value.key]
        : [],
    bottom: [],
  }))

  // TanStack's sorting/pagination/selection state, controlled through refs.
  const initialSorting =
    options.sorting !== undefined
      ? toValue(options.sorting)
      : options.initialSorting !== undefined
        ? toValue(options.initialSorting)
        : undefined
  const sorting = shallowRef<TableSortItem[]>(
    (initialSorting ?? []).map((item) => ({ id: item.id, desc: item.desc })),
  )

  const initialSelection =
    options.rowSelection !== undefined
      ? toValue(options.rowSelection)
      : options.initialRowSelection !== undefined
        ? toValue(options.initialRowSelection)
        : undefined
  const rowSelection = shallowRef<RowSelectionState>({ ...(initialSelection ?? {}) })

  const initialPagination =
    options.pagination !== undefined ? toValue(options.pagination) : undefined
  const configuredPageSize =
    options.pageSize !== undefined ? toValue(options.pageSize) : undefined
  const initialPageSize =
    initialPagination !== null &&
    initialPagination !== undefined &&
    initialPagination.pageSize > 0
      ? initialPagination.pageSize
      : (configuredPageSize ?? 10)
  const pagination = shallowRef<PaginationState>({
    pageIndex: Math.max(0, ((initialPagination?.page ?? 1) - 1)),
    pageSize: Math.max(1, initialPageSize),
  })

  watch(
    () => toValue(options.pagination),
    (next) => {
      if (next === null || next === undefined) {
        return
      }

      const pageIndex = Math.max(0, next.page - 1)
      const pageSize = next.pageSize > 0 ? next.pageSize : pagination.value.pageSize

      if (
        pagination.value.pageIndex === pageIndex &&
        pagination.value.pageSize === pageSize
      ) {
        return
      }

      pagination.value = { pageIndex, pageSize }
    },
  )

  watch(
    () => (options.sorting !== undefined ? toValue(options.sorting) : undefined),
    (next) => {
      if (next === undefined) {
        return
      }

      sorting.value = next.map((item) => ({ id: item.id, desc: item.desc }))
    },
  )

  watch(
    () =>
      options.rowSelection !== undefined
        ? toValue(options.rowSelection)
        : undefined,
    (next) => {
      if (next === undefined) {
        return
      }

      rowSelection.value = { ...next }
    },
  )

  function applySorting(updater: Updater<SortingState>): void {
    const next =
      typeof updater === 'function' ? updater(sorting.value) : updater

    sorting.value = next.map((item) => ({ id: item.id, desc: item.desc }))
    options.onSortingChange?.(sorting.value)
  }

  function applyPagination(updater: Updater<PaginationState>): void {
    const next =
      typeof updater === 'function' ? updater(pagination.value) : updater

    pagination.value = { pageIndex: next.pageIndex, pageSize: next.pageSize }
    options.onPaginationChange?.(pagination.value)
  }

  function applyRowSelection(updater: Updater<RowSelectionState>): void {
    const next =
      typeof updater === 'function' ? updater(rowSelection.value) : updater

    rowSelection.value = { ...next }
    options.onRowSelectionChange?.(rowSelection.value)
  }

  const textSortingFn: SortingFn<Row> = (rowA, rowB, columnId) =>
    String(rowA.getValue(columnId) ?? '').localeCompare(
      String(rowB.getValue(columnId) ?? ''),
    )

  const tableColumns = computed<ColumnDef<Row, unknown>[]>(() => {
    const currentLayout = layout.value
    const currentRanks = ranks.value
    const currentHiddenTones = hiddenTones.value

    return toValue(options.columns).map((spec): ColumnDef<Row, unknown> => {
      const text = spec.filter === 'text'
      const accessor = spec.sortValue ?? spec.filterValue
      const fixed = currentLayout.widths[spec.id] !== undefined
      const heat = currentLayout.heat && !currentLayout.heatOff.includes(spec.id)
      const renderCell = spec.cell

      const columnDef: ColumnDef<Row, unknown> = {
        id: spec.id,
        header: spec.label,
        enableSorting: spec.sortable === true,
        sortDescFirst: !text,
        sortingFn: text ? textSortingFn : 'basic',
        accessorFn: (row) => {
          const value = accessor?.(row)

          if (value !== undefined) {
            return value
          }

          return text ? '' : 0
        },
      }

      if (renderCell !== undefined) {
        columnDef.cell = ({ row }: CellContext<Row, unknown>) => {
          const value = spec.filterValue?.(row.original)
          const rank = row.original.isTotal
            ? null
            : (currentRanks.get(spec.id)?.(Number(value ?? 0)) ?? null)

          return renderCell(row.original, {
            fixed,
            heat,
            hiddenTones: currentHiddenTones,
            rank,
          })
        }
      }

      return columnDef
    })
  })

  const clientRowCount = computed(() => {
    const total = shownTotal.value

    if (total !== null && data.value[0] === total) {
      return Math.max(0, data.value.length - 1)
    }

    return data.value.length
  })

  const table = useVueTable<Row>({
    data,
    get columns() {
      return tableColumns.value
    },
    get state() {
      return {
        sorting: sorting.value,
        pagination: pagination.value,
        rowSelection: rowSelection.value,
        columnOrder: columnOrder.value,
        columnPinning: columnPinning.value,
        columnVisibility: columnVisibility.value,
        rowPinning: rowPinning.value,
        columnSizing:
          options.columnSizing !== undefined
            ? (toValue(options.columnSizing) ?? {})
            : {},
      }
    },
    get manualSorting() {
      return mode.value === 'server'
    },
    get manualPagination() {
      return mode.value === 'server'
    },
    get rowCount() {
      if (mode.value !== 'server') {
        return clientRowCount.value
      }

      const config = options.pagination !== undefined ? toValue(options.pagination) : undefined
      const total =
        config?.total ??
        (options.rowCount !== undefined ? toValue(options.rowCount) : undefined)

      return total ?? toValue(options.rows).length
    },
    get enableRowSelection() {
      return (row: { original: Row }) => row.original.isTotal !== true
    },
    getRowId: (row) => row.key,
    onSortingChange: applySorting,
    onPaginationChange: applyPagination,
    onRowSelectionChange: applyRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  return {
    table,
    tableColumns,
    data,
    shownTotal,
    rowPinning,
    rowSelection,
    sorting,
    pagination,
    layout,
    saveLayout,
    resetLayout,
    isLayoutModified,
    allIds,
    visualIds,
    movableIds,
    columnOrder,
    columnPinning,
    columnVisibility,
    hasHeat,
    heatEnabled,
    hiddenTones,
    ranks,
    columnHeat,
    setColumnHeat,
    setColumnShown,
    pin,
    showAllColumns,
    columnFilters,
  }
}
