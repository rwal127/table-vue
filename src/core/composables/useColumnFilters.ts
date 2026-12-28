import {
  computed,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue'
import type { TableColumnDef, TableRowBase } from '../types/table'
import { isFilterActive, matchesFilter, type ColumnFilter } from '../utils/columnFilter'

export type ColumnFilterSource<Row extends TableRowBase> =
  | ReadonlyMap<string, TableColumnDef<Row>>
  | readonly TableColumnDef<Row>[]

export interface UseColumnFiltersOptions<Row extends TableRowBase> {
  columns: MaybeRefOrGetter<ColumnFilterSource<Row>>
  rows: MaybeRefOrGetter<readonly Row[]>
}

export interface UseColumnFiltersReturn<Row extends TableRowBase> {
  filters: ShallowRef<ColumnFilter[]>
  openId: ShallowRef<string | null>
  active: ComputedRef<ColumnFilter[]>
  filteredRows: ComputedRef<Row[]>
  open: (id: string) => void
  onMenuCloseAutoFocus: (event: Event) => void
}

function isColumnArray<Row extends TableRowBase>(
  source: ColumnFilterSource<Row>,
): source is readonly TableColumnDef<Row>[] {
  return Array.isArray(source)
}

function toColumnMap<Row extends TableRowBase>(
  source: ColumnFilterSource<Row>,
): Map<string, TableColumnDef<Row>> {
  return isColumnArray(source)
    ? new Map(source.map((column) => [column.id, column]))
    : new Map(source)
}

/**
 * Client-side column filters kept for this visit only. A filter is opened from
 * a column's menu as a chip whose popover waits for the closing menu so focus
 * does not race; if the menu never hands focus back the chip opens after 300ms.
 * Columns without a filter kind are ignored, and filters for columns that
 * disappear are pruned.
 */
export function useColumnFilters<Row extends TableRowBase>(
  options: UseColumnFiltersOptions<Row>,
): UseColumnFiltersReturn<Row> {
  const filters = shallowRef<ColumnFilter[]>([])
  const openId = shallowRef<string | null>(null)
  const pendingId = shallowRef<string | null>(null)
  let pendingTimer: ReturnType<typeof setTimeout> | undefined

  function columnMap(): Map<string, TableColumnDef<Row>> {
    return toColumnMap(toValue(options.columns))
  }

  function filterableIds(): string[] {
    return [...columnMap().values()]
      .filter((column) => column.filter !== undefined)
      .map((column) => column.id)
  }

  function openPending(): void {
    if (pendingTimer !== undefined) {
      clearTimeout(pendingTimer)
      pendingTimer = undefined
    }

    if (pendingId.value === null) {
      return
    }

    openId.value = pendingId.value
    pendingId.value = null
  }

  function open(id: string): void {
    const column = columnMap().get(id)
    const kind = column?.filter

    if (kind === undefined) {
      return
    }

    if (!filters.value.some((filter) => filter.id === id)) {
      filters.value = [
        ...filters.value,
        { id, kind, text: '', min: '', max: '' },
      ]
    }

    pendingId.value = id
    // Should the menu close without handing the focus back, open anyway.
    if (pendingTimer !== undefined) {
      clearTimeout(pendingTimer)
    }
    pendingTimer = setTimeout(openPending, 300)
  }

  /** The column menu's `closeAutoFocus`: open the pending chip instead. */
  function onMenuCloseAutoFocus(event: Event): void {
    if (pendingId.value === null) {
      return
    }

    event.preventDefault()
    openPending()
  }

  onScopeDispose(() => {
    if (pendingTimer !== undefined) {
      clearTimeout(pendingTimer)
      pendingTimer = undefined
    }
  })

  watch(
    () => filterableIds(),
    (ids) => {
      filters.value = filters.value.filter((filter) => ids.includes(filter.id))

      if (pendingId.value !== null && !ids.includes(pendingId.value)) {
        pendingId.value = null
      }

      if (openId.value !== null && !ids.includes(openId.value)) {
        openId.value = null
      }
    },
  )

  const active = computed<ColumnFilter[]>(() => {
    const columns = columnMap()

    return filters.value.filter(
      (filter) =>
        columns.get(filter.id)?.filter !== undefined && isFilterActive(filter),
    )
  })

  const filteredRows = computed<Row[]>(() => {
    const columns = columnMap()
    const rows = toValue(options.rows)
    const activeFilters = active.value

    return rows.filter((row) =>
      activeFilters.every((filter) => {
        const column = columns.get(filter.id)

        return (
          column === undefined ||
          matchesFilter(filter, column.filterValue?.(row) ?? null)
        )
      }),
    )
  })

  return {
    filters,
    openId,
    active,
    filteredRows,
    open,
    onMenuCloseAutoFocus,
  }
}
