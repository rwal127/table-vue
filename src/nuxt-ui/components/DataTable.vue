<script lang="ts">
import type {
  StorageLike,
  TableColumnDef,
  TableLocale,
  TableMessages,
  TableMode,
  TablePaginationState,
  TableRowBase,
  TableSortItem,
} from '../../core'

/** Props of the generic Nuxt UI data table composition shell. */
export interface DataTableProps<Row extends TableRowBase = TableRowBase> {
  columns: readonly TableColumnDef<Row>[]
  rows: readonly Row[]
  total?: Row | null
  totalOf?: (rows: Row[], total: Row) => Row
  layoutKey?: string | null
  storage?: StorageLike | null
  mode?: TableMode
  ready?: boolean
  loading?: boolean
  placeholderRows?: number
  blankRow?: (key: string) => Row
  selectable?: boolean
  pagination?: TablePaginationState | null
  defaultPinLeft?: readonly string[]
  defaultPinRight?: readonly string[]
  title?: string
  emptyText?: string
  fitToWindow?: boolean
  locale?: TableLocale
  messages?: Partial<TableMessages>
}
</script>

<script setup lang="ts" generic="Row extends TableRowBase">
import UCheckbox from '@nuxt/ui/components/Checkbox.vue'
import USkeleton from '@nuxt/ui/components/Skeleton.vue'
import UTable from '@nuxt/ui/components/Table.vue'
import { useResizeObserver } from '@vueuse/core'
import {
  computed,
  getCurrentInstance,
  h,
  nextTick,
  onMounted,
  shallowRef,
  useSlots,
  useTemplateRef,
  watch,
  type VNodeChild,
} from 'vue'
import type { CellContext, SortingFn } from '@tanstack/vue-table'
import type { TableColumn, TableRow } from '@nuxt/ui'
import {
  provideTableI18n,
  useColumnDrag,
  useColumnResize,
  useCrosshairHover,
  useDataTable,
  useFitToWindow,
  useScrollCues,
  useTableI18n,
  type ColumnFilter,
  type TableCellContext,
  type TablePinSide,
} from '../../core'
import InPageFullscreen from './InPageFullscreen.vue'
import TableHeaderCell from './TableHeaderCell.vue'
import TablePagination from './TablePagination.vue'
import TableToolbar from './TableToolbar.vue'

/**
 * The unified table shell: `useDataTable` drives layout, filters, sorting,
 * pagination, selection and heatmap state, while Nuxt UI's `UTable` renders
 * the header cells, body rows and custom cell slots into the focused adapter
 * primitives (`InPageFullscreen`, `TableToolbar`, `TableHeaderCell`,
 * `TablePagination`).
 */
const props = withDefaults(defineProps<DataTableProps<Row>>(), {
  total: null,
  totalOf: undefined,
  layoutKey: null,
  storage: undefined,
  mode: 'client',
  ready: true,
  loading: false,
  placeholderRows: 20,
  blankRow: undefined,
  selectable: false,
  pagination: null,
  defaultPinLeft: () => [],
  defaultPinRight: () => [],
  title: undefined,
  emptyText: undefined,
  fitToWindow: true,
  locale: undefined,
  messages: undefined,
})

const emit = defineEmits<{
  rowClick: [row: Row, event: MouseEvent]
}>()

const fullscreen = defineModel<boolean>('fullscreen', { default: false })
const rowSelection = defineModel<Record<string, boolean>>('rowSelection', {
  default: () => ({}),
})
const sorting = defineModel<TableSortItem[]>('sorting', { default: () => [] })
const page = defineModel<number>('page', { default: 1 })

// Kept in sync locally so back-to-back selections before the parent prop
// flushes never read a stale model value.
const localSelection = shallowRef<Record<string, boolean>>({
  ...rowSelection.value,
})

watch(rowSelection, (next) => {
  localSelection.value = { ...next }
})

const slots = useSlots()

// ── i18n: per-table overrides layered over any app-level provider ──────────
const i18n = useTableI18n({
  locale: () => props.locale,
  messages: () => props.messages,
})
provideTableI18n({
  locale: i18n.locale,
  messages: i18n.messages,
})
const t = i18n.t

// ── Pagination: the `page` model is 1-indexed ──────────────────────────────
const pageChanged = shallowRef(false)
const paginationOverride = shallowRef<number | null>(null)

watch(
  () => props.pagination?.page,
  (next) => {
    paginationOverride.value =
      typeof next === 'number' && Number.isFinite(next)
        ? Math.max(1, Math.floor(next))
        : null
  },
)

const activePage = computed(() => {
  if (paginationOverride.value !== null) {
    return paginationOverride.value
  }

  const configured = props.pagination?.page

  if (
    !pageChanged.value &&
    page.value === 1 &&
    configured !== undefined &&
    configured > 1
  ) {
    return Math.max(1, Math.floor(configured))
  }

  return Math.max(1, Math.floor(page.value))
})

const paginationState = computed<TablePaginationState | null>(() => {
  const config = props.pagination

  if (config === null || config === undefined) {
    return null
  }

  return {
    page: activePage.value,
    pageSize: config.pageSize,
    total: config.total,
  }
})

const instance = getCurrentInstance()

function onPageChange(next: number): void {
  const normalized = Math.max(1, Math.floor(next))
  const previousActive = activePage.value
  const previousModel = page.value

  pageChanged.value = true
  paginationOverride.value = null
  page.value = normalized

  // The model's default may already equal `normalized` while the displayed
  // page came from `pagination.page`; still report the user's page change.
  if (previousModel === normalized && previousActive !== normalized) {
    instance?.emit('update:page', normalized)
  }
}

// ── The headless orchestrator ──────────────────────────────────────────────
const dt = useDataTable<Row>({
  columns: () => props.columns,
  rows: () => props.rows,
  total: () => props.total ?? null,
  totalOf: props.totalOf,
  layoutKey: () => props.layoutKey ?? null,
  storage: props.storage,
  defaultPinLeft: () => props.defaultPinLeft ?? [],
  defaultPinRight: () => props.defaultPinRight ?? [],
  mode: () => props.mode,
  ready: () => props.ready,
  placeholderRows: () => props.placeholderRows,
  blankRow: props.blankRow,
  pagination: () => paginationState.value,
  sorting: () => sorting.value,
  rowSelection: () => rowSelection.value,
  onSortingChange: (next) => {
    sorting.value = next.map((item) => ({ id: item.id, desc: item.desc }))
  },
  onRowSelectionChange: (next) => {
    rowSelection.value = { ...next }
  },
})

const {
  layout,
  saveLayout,
  resetLayout,
  isLayoutModified,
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
  shownTotal,
} = dt

// ── Selection column: always left-pinned first and unmovable ───────────────
const SELECT_COLUMN_ID = '__select__'
const SELECT_CHECKBOX_UI = {
  base: 'bg-default ring-inverted/45 group-hover/select:ring-inverted/80 hover:ring-inverted/80 dark:ring-inverted/50 dark:group-hover/select:ring-inverted/85 dark:hover:ring-inverted/85 transition-shadow',
}
const showSelect = computed(() => props.selectable)

const visualIds = computed(() => {
  const ids = dt.visualIds.value

  return showSelect.value ? [SELECT_COLUMN_ID, ...ids] : ids
})

const movableIds = computed(() =>
  dt.movableIds.value.filter((id) => id !== SELECT_COLUMN_ID),
)

const tableColumnPinning = computed(() => {
  const pinning = columnPinning.value

  return showSelect.value
    ? { left: [SELECT_COLUMN_ID, ...pinning.left], right: pinning.right }
    : { left: [...pinning.left], right: [...pinning.right] }
})

const tableColumnOrder = computed(() => {
  const order = columnOrder.value

  return showSelect.value ? [SELECT_COLUMN_ID, ...order] : [...order]
})

const tableColumnVisibility = computed(() => columnVisibility.value)

// ── Rows: sort / filter / slice, keeping the pinned total on top ───────────
const baseRows = computed<Row[]>(() => {
  if (!props.ready) {
    return dt.data.value
  }

  if (props.mode === 'server') {
    return [...props.rows]
  }

  return dt.columnFilters.filteredRows.value
})

const totalInData = computed(() => {
  const total = shownTotal.value

  return total !== null && props.ready && baseRows.value.length > 0
})

function compareSortValue(
  spec: TableColumnDef<Row>,
  left: Row,
  right: Row,
): number {
  const accessor = spec.sortValue ?? spec.filterValue
  const leftValue = accessor
    ? accessor(left)
    : spec.filter === 'text'
      ? ''
      : 0
  const rightValue = accessor
    ? accessor(right)
    : spec.filter === 'text'
      ? ''
      : 0

  if (spec.filter === 'text') {
    return String(leftValue ?? '').localeCompare(String(rightValue ?? ''))
  }

  if (typeof leftValue === 'number' && typeof rightValue === 'number') {
    return leftValue === rightValue ? 0 : leftValue > rightValue ? 1 : -1
  }

  const first = String(leftValue ?? '')
  const second = String(rightValue ?? '')

  return first === second ? 0 : first > second ? 1 : -1
}

const sortedDataRows = computed<Row[]>(() => {
  const base = baseRows.value

  if (!props.ready || props.mode === 'server' || sorting.value.length === 0) {
    return base
  }

  const columnById = new Map(
    props.columns.map((column) => [column.id, column]),
  )
  const activeSorting = sorting.value.filter(
    (item) => columnById.get(item.id)?.sortable === true,
  )

  if (activeSorting.length === 0) {
    return base
  }

  return base.slice().sort((left, right) => {
    for (const item of activeSorting) {
      const spec = columnById.get(item.id)

      if (spec === undefined) {
        continue
      }

      const difference = compareSortValue(spec, left, right)

      if (difference !== 0) {
        return item.desc ? -difference : difference
      }
    }

    return 0
  })
})

const pageDataRows = computed<Row[]>(() => {
  const config = props.pagination

  if (
    props.mode === 'server' ||
    !props.ready ||
    config === null ||
    config === undefined
  ) {
    return sortedDataRows.value
  }

  const size = Math.max(1, Math.floor(config.pageSize))
  const start = (activePage.value - 1) * size

  return sortedDataRows.value.slice(start, start + size)
})

const pinnedTotal = computed<Row | null>(() => {
  const total = shownTotal.value

  if (!totalInData.value || total === null || pageDataRows.value.length === 0) {
    return null
  }

  return total
})

const tableData = computed<Row[]>(() => {
  const total = pinnedTotal.value

  return total === null ? pageDataRows.value : [total, ...pageDataRows.value]
})

const tableRowPinning = computed(() => ({
  top: pinnedTotal.value === null ? [] : [pinnedTotal.value.key],
  bottom: [],
}))

function rowKey(row: Row): string {
  return row.key
}

// ── Selection helpers ──────────────────────────────────────────────────────
const pageSelectableKeys = computed(() =>
  pageDataRows.value
    .filter((row) => row.isTotal !== true)
    .map((row) => row.key),
)

const allPageSelected = computed(
  () =>
    pageSelectableKeys.value.length > 0 &&
    pageSelectableKeys.value.every(
      (key) => localSelection.value[key] === true,
    ),
)

const somePageSelected = computed(
  () =>
    !allPageSelected.value &&
    pageSelectableKeys.value.some(
      (key) => localSelection.value[key] === true,
    ),
)

function setRowSelected(key: string, selected: boolean): void {
  const next = { ...localSelection.value }

  if (selected) {
    next[key] = true
  } else {
    delete next[key]
  }

  localSelection.value = next
  rowSelection.value = next
}

function toggleAllPageRows(selected: boolean): void {
  const next = { ...localSelection.value }

  for (const key of pageSelectableKeys.value) {
    if (selected) {
      next[key] = true
    } else {
      delete next[key]
    }
  }

  localSelection.value = next
  rowSelection.value = next
}

// ── Layout, DOM refs, scroll cues & fitted height ──────────────────────────
const tableBox = useTemplateRef<HTMLElement>('tableBox')
const toolbar = useTemplateRef<HTMLElement>('toolbar')
const columnSizing = shallowRef<Record<string, number>>({})

const { cues: scrollCues, update: updateScrollCues } = useScrollCues({
  root: () =>
    tableBox.value?.querySelector<HTMLElement>('[data-slot="root"]') ?? null,
})

const { height: fitHeight, fit } = useFitToWindow({
  box: tableBox,
  above: toolbar,
  enabled: () => props.fitToWindow,
})

watch(fullscreen, () => {
  void nextTick(fit)
})

const tableStyle = computed(() => {
  const header = scrollCues.value.header

  return {
    ...(fitHeight.value === null ? {} : { maxHeight: `${fitHeight.value}px` }),
    ...(header > 0 ? { '--vt-header-height': `${header}px` } : {}),
  }
})

const scrollFades = computed(() => {
  const { left, right, up, down, top, scrollbar, gutter } = scrollCues.value
  const { left: pinnedLeft, right: pinnedRight } = pinnedInsets.value

  return [
    {
      edge: 'left',
      shown: left,
      class: [
        'top-0 w-2 bg-linear-to-r',
        pinnedLeft > 0 ? 'border-l border-accented' : '',
      ],
      style: { left: `${pinnedLeft}px`, bottom: `${scrollbar}px` },
    },
    {
      edge: 'right',
      shown: right,
      class: [
        'top-0 w-2 bg-linear-to-l',
        pinnedRight > 0 ? 'border-r border-accented' : '',
      ],
      style: { right: `${pinnedRight + gutter}px`, bottom: `${scrollbar}px` },
    },
    {
      edge: 'up',
      shown: up,
      class: 'inset-x-0 h-2 border-t border-accented bg-linear-to-b',
      style: { top: `${top}px` },
    },
    {
      edge: 'down',
      shown: down,
      class: 'inset-x-0 h-2 bg-linear-to-t',
      style: { bottom: `${scrollbar}px` },
    },
  ]
})

function tableElement(): HTMLTableElement | null {
  return tableBox.value?.querySelector('table') ?? null
}

function headerCells(): HTMLElement[] {
  // The header row, not the separator row UTable closes the thead with.
  const rows = tableBox.value?.querySelectorAll<HTMLElement>(
    'thead tr[data-slot="tr"]',
  )

  if (!rows || rows.length === 0) {
    return []
  }

  const row = rows[rows.length - 1]

  if (row === undefined) {
    return []
  }

  return [...row.children].filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.tagName === 'TH',
  )
}

function measure(): void {
  const headers = headerCells()

  if (headers.length === 0 || headers.length !== visualIds.value.length) {
    return
  }

  const next = Object.fromEntries(
    visualIds.value.map((id, index) => [
      id,
      Math.round(headers[index]?.getBoundingClientRect().width ?? 0),
    ]),
  )

  if (JSON.stringify(next) !== JSON.stringify(columnSizing.value)) {
    columnSizing.value = next
  }

  updateScrollCues()
}

useResizeObserver(tableElement, measure)

watch(
  [visualIds, tableData, () => layout.value.widths],
  () => {
    void nextTick(measure)
  },
  { flush: 'post' },
)

onMounted(() => {
  void nextTick(measure)
})

// ── Column widths, pinning & drag ──────────────────────────────────────────
const pinnedInsets = computed(() => {
  const width = (ids: readonly string[]) =>
    ids
      .filter((id) => visualIds.value.includes(id))
      .reduce((sum, id) => sum + (columnSizing.value[id] ?? 0), 0)

  return {
    left: width(tableColumnPinning.value.left),
    right: width(tableColumnPinning.value.right),
  }
})

function pinSide(id: string): TablePinSide {
  if (tableColumnPinning.value.left.includes(id)) {
    return 'left'
  }

  if (tableColumnPinning.value.right.includes(id)) {
    return 'right'
  }

  return false
}

const { resizingId, sized, widthStyle, startResize, fitColumn } =
  useColumnResize({
    layout,
    save: saveLayout,
    onStart: () => {
      clearHover()
    },
  })

const hover = useCrosshairHover({
  visualIds,
  rowIdAt: (index) => renderedRowKeys.value[index] ?? null,
  disabled: () => dragActive.value || resizingId.value !== null,
})

const { hoveredRowId, hoveredColumnId, onPointerOver, clearHover } = hover

const renderedRowKeys = computed(() => {
  const total = pinnedTotal.value
  const keys = pageDataRows.value.map((row) => row.key)

  return total === null ? keys : [total.key, ...keys]
})

const {
  draggedId,
  dragActive,
  shifts,
  startDrag,
  endDrag,
  onDragover: onTableDragover,
  onDrop: onTableDrop,
} = useColumnDrag({
  table: tableElement,
  headers: headerCells,
  visualIds,
  movableIds,
  order: columnOrder,
  onReorder: (order) => {
    saveLayout({ order })
  },
  onStart: () => {
    clearHover()
  },
})

function headerShift(id: string): Record<string, string> {
  const shift = shifts.value[id]

  return shift ? { translate: `${shift}px` } : {}
}

// ── Crosshair hover classes ────────────────────────────────────────────────
const HOVER_BAND =
  'before:pointer-events-none before:absolute before:inset-0 before:bg-inverted/10'
const HOVER_CROSS =
  'before:pointer-events-none before:absolute before:inset-0 before:bg-inverted/20 before:ring-1 before:ring-inset before:ring-inverted/50'

function headerClass(base: string, id: string): string {
  const pinned = pinSide(id) !== false

  return [
    base,
    id === SELECT_COLUMN_ID ? 'group/select' : '',
    pinned ? 'bg-default' : 'relative',
    hoveredColumnId.value === id ? HOVER_BAND : '',
    dragActive.value && !pinned
      ? 'transition-[translate] duration-200 ease-out'
      : '',
    draggedId.value === id
      ? 'relative z-[1] bg-default outline-2 -outline-offset-2 outline-dashed outline-primary'
      : '',
  ]
    .filter(Boolean)
    .join(' ')
}

function cellClass(base: string, id: string, rowId: string): string {
  const pinned = pinSide(id) !== false
  const selected = localSelection.value[rowId] === true
  const inColumn = hoveredColumnId.value === id
  const inRow = hoveredRowId.value === rowId
  const pinnedDecoration =
    'after:pointer-events-none after:absolute after:inset-0 after:locked-stripes-soft after:transition-opacity after:duration-200' +
    ` ${dragActive.value ? 'after:opacity-100' : 'after:opacity-0'}`

  return [
    base,
    id === SELECT_COLUMN_ID ? 'group/select' : '',
    pinned
      ? pinnedDecoration
      : selected
        ? 'relative bg-primary/10'
        : 'relative',
    inColumn && inRow
      ? HOVER_CROSS
      : inColumn || inRow
        ? HOVER_BAND
        : '',
  ]
    .filter(Boolean)
    .join(' ')
}

// ── Header cell & menu wiring ──────────────────────────────────────────────
const filteredIds = computed(
  () => new Set(columnFilters.active.value.map((filter) => filter.id)),
)

function sortedState(id: string): false | 'asc' | 'desc' {
  const item = sorting.value.find((candidate) => candidate.id === id)

  return item === undefined ? false : item.desc ? 'desc' : 'asc'
}

function applySort(id: string, multi: boolean, desc?: boolean): void {
  const spec = props.columns.find((column) => column.id === id)

  if (spec?.sortable !== true) {
    return
  }

  const current = sorting.value
  const existing = current.find((item) => item.id === id)
  const nextDesc =
    desc ?? (existing !== undefined ? !existing.desc : spec.filter !== 'text')
  let next: TableSortItem[]

  if (multi) {
    next =
      existing === undefined
        ? [
            ...current.map((item) => ({ id: item.id, desc: item.desc })),
            { id, desc: nextDesc },
          ]
        : current.map((item) =>
            item.id === id
              ? { id, desc: nextDesc }
              : { id: item.id, desc: item.desc },
          )
  } else {
    next = [{ id, desc: nextDesc }]
  }

  sorting.value = next
}

function headerFor(spec: TableColumnDef<Row>) {
  return () =>
    h(TableHeaderCell, {
      column: spec,
      sorted: sortedState(spec.id),
      filtered: filteredIds.value.has(spec.id),
      pinned: pinSide(spec.id),
      fixed: sized(spec.id),
      resizing: resizingId.value === spec.id,
      dragActive: dragActive.value,
      heatChecked: !layout.value.heatOff.includes(spec.id),
      heatDisabled: !layout.value.heat,
      filterable: props.mode !== 'server' && spec.filter !== undefined,
      onSort: (multi: boolean, desc?: boolean) => applySort(spec.id, multi, desc),
      onFilter: () => {
        columnFilters.open(spec.id)
      },
      onPin: (side: TablePinSide) => {
        pin(spec.id, side)
      },
      onFitWidth: () => {
        fitColumn(spec.id)
      },
      onToggleHeat: (checked: boolean) => {
        setColumnHeat(spec.id, checked)
      },
      onHide: () => {
        setColumnShown(spec.id, false)
      },
      onDragStart: (event: DragEvent) => {
        startDrag(spec.id, event)
      },
      onDragEnd: () => {
        endDrag()
      },
      onResizeStart: (event: PointerEvent) => {
        startResize(spec.id, event)
      },
      onMenuCloseAutoFocus: (event: Event) => {
        columnFilters.onMenuCloseAutoFocus(event)
      },
    })
}

// ── Cells & skeletons ──────────────────────────────────────────────────────
const NAME_SKELETONS = ['w-40', 'w-32', 'w-44', 'w-36'] as const

function lineBar(width: string) {
  return h('div', { class: 'flex h-5 items-center' }, [
    h(USkeleton, {
      class: ['h-4', width, 'bg-accented/70 dark:bg-elevated'],
    }),
  ])
}

function skeletonCell(spec: TableColumnDef<Row>, index: number) {
  switch (spec.skeleton) {
    case 'name':
      return lineBar(
        NAME_SKELETONS[index % NAME_SKELETONS.length] ?? 'w-40',
      )
    case 'text':
    case 'custom':
      return lineBar('w-32')
    case 'number':
      return lineBar('w-12')
    default:
      // A heat cell's skeleton is the cell's own tile, so it lands in place.
      return h(USkeleton, {
        class: [
          'h-8 rounded-[3px]',
          sized(spec.id) ? 'w-full' : 'w-full min-w-24',
          'bg-accented/70 dark:bg-elevated',
        ],
      })
  }
}

function renderCell(
  spec: TableColumnDef<Row>,
  context: CellContext<Row, unknown>,
): VNodeChild {
  const original = context.row.original
  const waits =
    !props.ready ||
    (props.loading &&
      (spec.skeleton === 'number' || spec.skeleton === 'tile'))

  if (waits) {
    return skeletonCell(spec, context.row.index)
  }

  const reach = spec.sortValue ?? spec.filterValue
  const cellContext: TableCellContext = {
    fixed: sized(spec.id),
    heat: columnHeat(spec.id),
    hiddenTones: hiddenTones.value,
    rank:
      original.isTotal === true
        ? null
        : (ranks.value
            .get(spec.id)
            ?.(Number(spec.filterValue?.(original) ?? 0)) ?? null),
  }
  const slot = slots[`${spec.id}-cell`]

  if (slot !== undefined) {
    const value = reach === undefined ? undefined : reach(original)

    return slot({ row: original, context: cellContext, value })
  }

  if (spec.cell !== undefined) {
    return spec.cell(original, cellContext)
  }

  const value = reach === undefined ? undefined : reach(original)

  if (value === undefined || value === null || value === '') {
    return '\u00A0'
  }

  return String(value)
}

const textSortingFn: SortingFn<Row> = (rowA, rowB, columnId) =>
  String(rowA.getValue(columnId) ?? '').localeCompare(
    String(rowB.getValue(columnId) ?? ''),
  )

function columnFor(spec: TableColumnDef<Row>): TableColumn<Row> {
  const text = spec.filter === 'text'
  const heatTh =
    spec.heat !== undefined
      ? 'p-px text-center whitespace-normal leading-tight'
      : ''
  const heatTd = spec.heat !== undefined ? 'p-px' : ''

  return {
    id: spec.id,
    header: headerFor(spec),
    enableSorting: spec.sortable === true,
    sortDescFirst: !text,
    sortingFn: text ? textSortingFn : 'basic',
    accessorFn: (row) => {
      const accessor = spec.sortValue ?? spec.filterValue
      const value = accessor?.(row)

      if (value !== undefined) {
        return value
      }

      return text ? '' : 0
    },
    cell: (context) => renderCell(spec, context),
    meta: {
      class: {
        th: (context: { column: { id: string } }) =>
          headerClass(heatTh, context.column.id),
        td: (context: { column: { id: string }; row: { id: string } }) =>
          cellClass(heatTd, context.column.id, context.row.id),
      },
      style: {
        th: (context: { column: { id: string } }) => ({
          ...headerShift(context.column.id),
          ...widthStyle(context.column.id),
          ...(pinSide(context.column.id) !== false
            ? { backgroundColor: 'var(--ui-bg)' }
            : {}),
        }),
        td: (context: {
          column: { id: string }
          row: { id: string }
        }) => ({
          ...widthStyle(context.column.id),
          ...(pinSide(context.column.id) !== false
            ? {
                backgroundColor:
                  localSelection.value[context.row.id] === true
                    ? 'color-mix(in oklab, var(--ui-primary) 10%, var(--ui-bg))'
                    : 'var(--ui-bg)',
              }
            : {}),
        }),
      },
    },
  }
}

function buildSelectColumn(): TableColumn<Row> {
  return {
    id: SELECT_COLUMN_ID,
    enableSorting: false,
    enableHiding: false,
    header: () =>
      h(
        'div',
        {
          class:
            'relative z-[1] flex items-center justify-center px-1 py-1',
        },
        [
          h(UCheckbox, {
            modelValue: allPageSelected.value
              ? true
              : somePageSelected.value
                ? 'indeterminate'
                : false,
            'onUpdate:modelValue': (value: unknown) => {
              toggleAllPageRows(!!value)
            },
            'aria-label': t('selectAll'),
            ui: SELECT_CHECKBOX_UI,
          }),
        ],
      ),
    cell: ({ row }) => {
      if (row.original.isTotal === true) {
        return null
      }

      return h(
        'div',
        {
          class:
            'relative z-[1] flex items-center justify-center px-1',
          'data-select-cell': '',
          onClick: (event: MouseEvent) => {
            event.stopPropagation()
          },
        },
        [
          h(UCheckbox, {
            modelValue: localSelection.value[row.original.key] === true,
            'onUpdate:modelValue': (value: unknown) => {
              setRowSelected(row.original.key, !!value)
            },
            'aria-label': t('selectRow'),
            ui: SELECT_CHECKBOX_UI,
          }),
        ],
      )
    },
    meta: {
      class: {
        th: () => headerClass('', SELECT_COLUMN_ID),
        td: (context: { row: { id: string } }) =>
          cellClass('', SELECT_COLUMN_ID, context.row.id),
      },
      style: {
        th: () => ({
          ...widthStyle(SELECT_COLUMN_ID),
          backgroundColor: 'var(--ui-bg)',
        }),
        td: (context: { row: { id: string } }) => ({
          ...widthStyle(SELECT_COLUMN_ID),
          backgroundColor:
            localSelection.value[context.row.id] === true
              ? 'color-mix(in oklab, var(--ui-primary) 10%, var(--ui-bg))'
              : 'var(--ui-bg)',
        }),
      },
    },
  }
}

const displayColumns = computed<TableColumn<Row>[]>(() => {
  const columns: TableColumn<Row>[] = showSelect.value
    ? [buildSelectColumn()]
    : []

  for (const spec of props.columns) {
    columns.push(columnFor(spec))
  }

  return columns
})

// ── Toolbar items & pagination ─────────────────────────────────────────────
const toolbarColumns = computed(() =>
  props.columns
    .filter((column) => column.placeholder !== true)
    .map((column) => ({ id: column.id, label: column.label })),
)

const filtersModel = computed<ColumnFilter[]>({
  get: () => columnFilters.filters.value,
  set: (value) => {
    columnFilters.filters.value = value
  },
})

const openFilterIdModel = computed<string | null>({
  get: () => columnFilters.openId.value,
  set: (value) => {
    columnFilters.openId.value = value
  },
})

const heatEnabledModel = computed<boolean>({
  get: () => heatEnabled.value,
  set: (value) => {
    heatEnabled.value = value
  },
})

const hiddenTonesModel = computed<ReadonlySet<number>>({
  get: () => hiddenTones.value,
  set: (value) => {
    hiddenTones.value = value
  },
})

const resolvedEmptyText = computed(() => props.emptyText ?? t('empty'))

const sortingOptions = computed(() => ({
  enableSortingRemoval: false,
  manualSorting: props.mode === 'server',
}))

const busy = computed(() => props.loading || !props.ready)

// ── Row clicks ─────────────────────────────────────────────────────────────
function handleRowSelect(event: Event, row: TableRow<Row>): void {
  if (row.original.isTotal === true) {
    return
  }

  const target = event.target as Element | null

  if (
    target !== null &&
    typeof target.closest === 'function' &&
    target.closest(
      'button, a, input, [role="checkbox"], [data-select-cell]',
    ) !== null
  ) {
    return
  }

  emit('rowClick', row.original, event as MouseEvent)
}

const tableUi = {
  root: 'max-h-[calc(100vh-16rem)] [&::-webkit-scrollbar:vertical]:w-0',
  thead: 'z-[4] bg-default backdrop-blur-none',
  th: 'h-12 py-0 whitespace-nowrap',
  td: 'py-1 whitespace-nowrap',
  tbody:
    '[&>tr[data-pinned=top]>td]:sticky [&>tr[data-pinned=top]>td]:top-[var(--vt-header-height,3rem)] [&>tr[data-pinned=top]>td]:z-[2] [&>tr[data-pinned=top]>td]:bg-default [&>tr[data-pinned=top]>td[data-pinned=left]]:z-[3] [&>tr[data-pinned=top]>td[data-pinned=right]]:z-[3] [&>tr[data-pinned=top]>td]:border-b [&>tr[data-pinned=top]>td]:border-accented [&>tr[data-pinned=top]>td]:font-semibold',
}
</script>

<template>
  <InPageFullscreen
    v-model:open="fullscreen"
    :title="title"
  >
    <template
      v-if="$slots['fullscreen-start']"
      #start
    >
      <slot name="fullscreen-start" />
    </template>
    <template
      v-if="$slots['fullscreen-center']"
      #center
    >
      <slot name="fullscreen-center" />
    </template>

    <div class="space-y-2">
      <div ref="toolbar">
        <TableToolbar
          v-model:fullscreen="fullscreen"
          v-model:filters="filtersModel"
          v-model:open-filter-id="openFilterIdModel"
          v-model:heat-enabled="heatEnabledModel"
          v-model:hidden-tones="hiddenTonesModel"
          :columns="toolbarColumns"
          :hidden-ids="layout.hidden"
          :has-total="total !== null && total !== undefined"
          :hide-total="layout.hideTotal"
          :is-layout-modified="isLayoutModified"
          :has-heat="hasHeat"
          @toggle-total="(shown: boolean) => saveLayout({ hideTotal: !shown })"
          @toggle-column="(id: string, shown: boolean) => setColumnShown(id, shown)"
          @show-all="showAllColumns"
          @reset-layout="resetLayout"
        >
          <template #toolbar>
            <slot name="toolbar" />
          </template>
          <template #toolbar-end>
            <slot name="toolbar-end" />
            <TablePagination
              v-if="pagination"
              :page="activePage"
              :page-size="pagination.pageSize"
              :total="pagination.total"
              @update:page="onPageChange"
            />
          </template>
          <template #panel>
            <slot name="panel" />
          </template>
        </TableToolbar>
      </div>

      <div
        ref="tableBox"
        class="relative isolate overflow-hidden rounded-lg border border-default"
        :class="
          resizingId === null
            ? ''
            : 'cursor-col-resize select-none [&_*]:cursor-col-resize'
        "
        :aria-busy="busy"
        @dragover="onTableDragover"
        @drop="onTableDrop"
        @pointerover="onPointerOver"
        @pointerleave="clearHover"
      >
        <UTable
          :data="tableData"
          :columns="displayColumns"
          :get-row-id="rowKey"
          :row-pinning="tableRowPinning"
          :column-pinning="tableColumnPinning"
          :column-order="tableColumnOrder"
          :column-visibility="tableColumnVisibility"
          :column-sizing="columnSizing"
          :sorting="sorting"
          :sorting-options="sortingOptions"
          :row-selection="localSelection"
          :empty="resolvedEmptyText"
          sticky
          :style="tableStyle"
          :ui="tableUi"
          :on-select="handleRowSelect"
        >
          <template
            v-if="$slots.empty"
            #empty
          >
            <slot name="empty" />
          </template>
        </UTable>

        <div
          v-for="fade in scrollFades"
          :key="fade.edge"
          aria-hidden="true"
          class="pointer-events-none absolute z-[5] from-black/10 to-transparent transition-opacity duration-200 dark:from-black/30"
          :class="[fade.class, fade.shown ? 'opacity-100' : 'opacity-0']"
          :style="fade.style"
        />
      </div>
    </div>
  </InPageFullscreen>
</template>
