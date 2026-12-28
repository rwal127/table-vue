import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref, shallowRef } from 'vue'
import { useDataTable } from '../../../src/core'
import type {
  StorageLike,
  TableColumnDef,
  TableLayout,
  TableMode,
  TableRowBase,
} from '../../../src/core'

interface TestRow extends TableRowBase {
  name: string
  group: string
  score: number
  share: number
}

const ROWS: TestRow[] = [
  { key: 'r1', name: 'Alpha', group: 'A', score: 10, share: 50 },
  { key: 'r2', name: 'Beta', group: 'B', score: 30, share: 20 },
  { key: 'r3', name: 'Gamma', group: 'A', score: 20, share: 30 },
]

const TOTAL: TestRow = {
  key: 'total',
  name: 'Total',
  group: '',
  score: 60,
  share: 100,
  isTotal: true,
}

const COLUMNS: TableColumnDef<TestRow>[] = [
  { id: 'name', label: 'Name', filter: 'text', filterValue: (row) => row.name, sortable: true },
  { id: 'group', label: 'Group', filter: 'text', filterValue: (row) => row.group, sortable: true },
  { id: 'score', label: 'Score', filter: 'number', filterValue: (row) => row.score, sortable: true, heat: 'share' },
  { id: 'share', label: 'Share', filter: 'percent', filterValue: (row) => row.share, sortable: true, heat: 'share' },
  { id: 'rank', label: 'Rank', filterValue: (row) => row.score, heat: 'rank' },
]

const scopes: Array<ReturnType<typeof effectScope>> = []

function runTable<T>(fn: () => T): T {
  const scope = effectScope()
  const result = scope.run(fn)

  if (result === undefined) {
    throw new Error('composable did not return a value')
  }

  scopes.push(scope)
  return result
}

function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map<string, string>(Object.entries(initial))
  const getItem = vi.fn((key: string) => items.get(key) ?? null)
  const setItem = vi.fn((key: string, value: string) => {
    items.set(key, value)
  })
  const storage: StorageLike = { getItem, setItem }

  return { storage, items, getItem, setItem }
}

function ids(rows: Array<{ id: string }>): string[] {
  return rows.map((row) => row.id)
}

afterEach(() => {
  while (scopes.length > 0) {
    scopes.pop()?.stop()
  }
  vi.unstubAllGlobals()
})

describe('useDataTable', () => {
  it('derives column ids, pinning, visual order and heat metadata', () => {
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => ROWS,
        layoutKey: null,
        storage: null,
        defaultPinLeft: ['name'],
        defaultPinRight: ['share'],
      }),
    )

    expect(state.allIds.value).toEqual(['name', 'group', 'score', 'share', 'rank'])
    expect(state.columnOrder.value).toEqual(['name', 'group', 'score', 'share', 'rank'])
    expect(state.columnPinning.value).toEqual({ left: ['name'], right: ['share'] })
    expect(state.visualIds.value).toEqual(['name', 'group', 'score', 'rank', 'share'])
    expect(state.movableIds.value).toEqual(['group', 'score', 'rank'])
    expect(state.columnVisibility.value).toEqual({})
    expect(state.hasHeat.value).toBe(true)
    expect(state.heatEnabled.value).toBe(true)
    expect(state.hiddenTones.value.size).toBe(0)
    expect(state.ranks.value.has('rank')).toBe(true)
    expect(state.ranks.value.has('score')).toBe(false)
    expect(state.isLayoutModified.value).toBe(false)
    expect(state.columnFilters.filters.value).toEqual([])
    expect(state.table.getRowModel().rows).toHaveLength(3)
  })

  it('hasHeat ignores columns without heat and placeholder columns', () => {
    const plain: TableColumnDef<TestRow>[] = [
      { id: 'name', label: 'Name', filter: 'text', filterValue: (row) => row.name },
      { id: 'placeholder', label: 'Placeholder', heat: 'share', placeholder: true },
    ]
    const state = runTable(() =>
      useDataTable({ columns: plain, rows: ROWS, layoutKey: null, storage: null }),
    )

    expect(state.hasHeat.value).toBe(false)
    expect(state.ranks.value.size).toBe(0)
  })

  it('pins, unpins, hides, shows all and resets layout with persistence', () => {
    const { storage, items } = memoryStorage()
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => ROWS,
        layoutKey: 'table-layout',
        storage,
        defaultPinLeft: ['name'],
      }),
    )

    state.pin('score', 'left')
    expect(state.columnPinning.value).toEqual({ left: ['name', 'score'], right: [] })
    expect(state.visualIds.value).toEqual(['name', 'score', 'group', 'share', 'rank'])
    expect(state.movableIds.value).toEqual(['group', 'share', 'rank'])
    expect(state.isLayoutModified.value).toBe(true)
    expect(JSON.parse(items.get('table-layout') ?? '{}').left).toEqual(['name', 'score'])

    state.pin('name', 'right')
    expect(state.columnPinning.value).toEqual({ left: ['score'], right: ['name'] })
    expect(state.visualIds.value).toEqual(['score', 'group', 'share', 'rank', 'name'])

    state.pin('score', false)
    expect(state.columnPinning.value).toEqual({ left: [], right: ['name'] })

    state.setColumnShown('group', false)
    expect(state.columnVisibility.value).toEqual({ group: false })
    expect(state.visualIds.value).toEqual(['score', 'share', 'rank', 'name'])

    state.setColumnShown('rank', false)
    expect(state.visualIds.value).toEqual(['score', 'share', 'name'])

    state.showAllColumns()
    expect(state.columnVisibility.value).toEqual({})
    expect(state.visualIds.value).toEqual(['group', 'score', 'share', 'rank', 'name'])

    state.resetLayout()
    expect(state.layout.value.left).toEqual(['name'])
    expect(state.layout.value.right).toEqual([])
    expect(state.layout.value.hidden).toEqual([])
    expect(state.visualIds.value).toEqual(['name', 'group', 'score', 'share', 'rank'])
    expect(state.isLayoutModified.value).toBe(false)
    expect(JSON.parse(items.get('table-layout') ?? '{}')).toEqual(state.layout.value)
  })

  it('loads a stored layout and keeps order, widths and visibility helpers in sync', () => {
    const stored: TableLayout = {
      hidden: ['rank'],
      order: ['share', 'name'],
      left: ['name'],
      right: [],
      widths: { score: 140 },
      hideTotal: false,
      heat: false,
      heatOff: ['score'],
      hiddenTones: [2],
    }
    const { storage } = memoryStorage({ table: JSON.stringify(stored) })
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => ROWS,
        layoutKey: 'table',
        storage,
        defaultPinLeft: ['name'],
      }),
    )

    expect(state.layout.value).toEqual(stored)
    expect(state.isLayoutModified.value).toBe(true)
    expect(state.columnOrder.value).toEqual(['share', 'name', 'group', 'score', 'rank'])
    expect(state.columnVisibility.value).toEqual({ rank: false })
    expect(state.visualIds.value).toEqual(['name', 'share', 'group', 'score'])
    expect(state.heatEnabled.value).toBe(false)
    expect(state.columnHeat('score')).toBe(false)
    expect(state.columnHeat('share')).toBe(false)
    expect([...state.hiddenTones.value]).toEqual([2])

    state.saveLayout({ order: ['rank', 'score'], widths: { score: 220 } })
    expect(state.columnOrder.value).toEqual([
      'rank',
      'score',
      'name',
      'group',
      'share',
    ])
    expect(state.layout.value.widths).toEqual({ score: 220 })
    expect(state.visualIds.value).toEqual(['name', 'score', 'group', 'share'])
  })

  it('sorts client rows through TanStack and reports sorting changes', async () => {
    const onSortingChange = vi.fn()
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => ROWS,
        layoutKey: null,
        storage: null,
        onSortingChange,
      }),
    )

    state.table.setSorting([{ id: 'score', desc: true }])
    await nextTick()

    expect(state.sorting.value).toEqual([{ id: 'score', desc: true }])
    expect(onSortingChange).toHaveBeenCalledWith([{ id: 'score', desc: true }])
    expect(ids(state.table.getRowModel().rows)).toEqual(['r2', 'r3', 'r1'])

    state.sorting.value = [{ id: 'name', desc: false }]
    await nextTick()
    expect(ids(state.table.getRowModel().rows)).toEqual(['r1', 'r2', 'r3'])

    // Text columns sort places first (ascending), numbers largest first.
    expect(state.table.getColumn('name')?.columnDef.sortDescFirst).toBe(false)
    expect(state.table.getColumn('score')?.columnDef.sortDescFirst).toBe(true)
  })

  it('paginates client rows and reports page changes', async () => {
    const rows: TestRow[] = Array.from({ length: 5 }, (_, index) => ({
      key: `r${index + 1}`,
      name: `Row ${index + 1}`,
      group: index % 2 === 0 ? 'A' : 'B',
      score: (index + 1) * 10,
      share: (index + 1) * 10,
    }))
    const onPaginationChange = vi.fn()
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => rows,
        layoutKey: null,
        storage: null,
        pageSize: 2,
        onPaginationChange,
      }),
    )

    expect(state.pagination.value).toEqual({ pageIndex: 0, pageSize: 2 })
    expect(state.table.getRowCount()).toBe(5)
    expect(state.table.getPageCount()).toBe(3)
    expect(ids(state.table.getRowModel().rows)).toEqual(['r1', 'r2'])

    state.table.setPageIndex(1)
    await nextTick()
    expect(state.pagination.value.pageIndex).toBe(1)
    expect(onPaginationChange).toHaveBeenCalledWith({ pageIndex: 1, pageSize: 2 })
    expect(ids(state.table.getRowModel().rows)).toEqual(['r3', 'r4'])

    state.pagination.value = { pageIndex: 2, pageSize: 2 }
    await nextTick()
    expect(ids(state.table.getRowModel().rows)).toEqual(['r5'])

    // Page count and rows respect a reactive page-size change.
    state.pagination.value = { pageIndex: 0, pageSize: 3 }
    await nextTick()
    expect(state.table.getPageCount()).toBe(2)
    expect(ids(state.table.getRowModel().rows)).toEqual(['r1', 'r2', 'r3'])
  })

  it('syncs a reactive pagination config (page is 1-indexed)', async () => {
    const pagination = ref({ page: 2, pageSize: 2, total: 5 })
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => ROWS,
        layoutKey: null,
        storage: null,
        pagination,
      }),
    )

    expect(state.pagination.value).toEqual({ pageIndex: 1, pageSize: 2 })
    expect(state.table.getRowCount()).toBe(3)

    pagination.value = { page: 3, pageSize: 5, total: 5 }
    await nextTick()
    expect(state.pagination.value).toEqual({ pageIndex: 2, pageSize: 5 })
  })

  it('server mode sets manual sorting/pagination and never sorts or slices client rows', async () => {
    const mode = ref<TableMode>('server')
    const pagination = ref({ page: 2, pageSize: 2, total: 100 })
    const onPaginationChange = vi.fn()
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => ROWS,
        layoutKey: null,
        storage: null,
        mode,
        pagination,
        onPaginationChange,
      }),
    )

    expect(state.table.options.manualSorting).toBe(true)
    expect(state.table.options.manualPagination).toBe(true)
    expect(state.pagination.value).toEqual({ pageIndex: 1, pageSize: 2 })
    expect(state.table.getRowCount()).toBe(100)
    expect(state.table.getPageCount()).toBe(50)
    expect(ids(state.table.getRowModel().rows)).toEqual(['r1', 'r2', 'r3'])

    state.table.setSorting([{ id: 'score', desc: true }])
    await nextTick()
    expect(state.sorting.value).toEqual([{ id: 'score', desc: true }])
    expect(ids(state.table.getRowModel().rows)).toEqual(['r1', 'r2', 'r3'])

    state.table.setPageIndex(4)
    await nextTick()
    expect(state.pagination.value.pageIndex).toBe(4)
    expect(onPaginationChange).toHaveBeenCalledWith({ pageIndex: 4, pageSize: 2 })
    expect(ids(state.table.getRowModel().rows)).toEqual(['r1', 'r2', 'r3'])

    // Switching back to client mode re-enables local sorting and slicing.
    mode.value = 'client'
    await nextTick()
    expect(state.table.options.manualSorting).toBe(false)
    expect(state.table.options.manualPagination).toBe(false)
    expect(state.table.getPageCount()).toBe(2)
  })

  it('prepends the total row, pins it on top, hides it, and recomputes it under filters', async () => {
    const totalOf = vi.fn((rows: TestRow[], total: TestRow): TestRow => ({
      ...total,
      score: rows.reduce((sum, row) => sum + row.score, 0),
      share: rows.reduce((sum, row) => sum + row.share, 0),
    }))
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => ROWS,
        total: () => TOTAL,
        totalOf,
        layoutKey: null,
        storage: null,
        defaultPinLeft: ['name'],
      }),
    )

    expect(totalOf).not.toHaveBeenCalled()
    expect(state.shownTotal.value).toBe(TOTAL)
    expect(state.data.value).toEqual([TOTAL, ...ROWS])
    expect(state.rowPinning.value).toEqual({ top: ['total'], bottom: [] })
    expect(ids(state.table.getTopRows())).toEqual(['total'])
    expect(ids(state.table.getCenterRows())).toEqual(['r1', 'r2', 'r3'])
    expect(state.table.getCoreRowModel().flatRows.find((row) => row.id === 'total')?.getCanSelect()).toBe(false)

    // Filter to group A: total is recomputed from the surviving rows.
    state.columnFilters.filters.value = [
      { id: 'group', kind: 'text', text: 'A', min: '', max: '' },
    ]
    await nextTick()

    expect(totalOf).toHaveBeenCalledWith([ROWS[0], ROWS[2]], TOTAL)
    expect(state.columnFilters.filteredRows.value).toEqual([ROWS[0], ROWS[2]])
    expect(state.shownTotal.value).toMatchObject({ key: 'total', score: 30, share: 80 })
    expect(state.data.value.map((row) => row.key)).toEqual(['total', 'r1', 'r3'])
    expect(state.rowPinning.value.top).toEqual(['total'])
    await nextTick()
    expect(ids(state.table.getRowModel().rows)).toEqual(['total', 'r1', 'r3'])

    state.columnFilters.filters.value = []
    await nextTick()
    expect(state.shownTotal.value).toBe(TOTAL)
    expect(state.data.value.map((row) => row.key)).toEqual([
      'total',
      'r1',
      'r2',
      'r3',
    ])

    // hideTotal removes it from data and row pinning.
    state.saveLayout({ hideTotal: true })
    await nextTick()
    expect(state.shownTotal.value).toBeNull()
    expect(state.rowPinning.value).toEqual({ top: [], bottom: [] })
    expect(state.data.value.map((row) => row.key)).toEqual(['r1', 'r2', 'r3'])

    state.resetLayout()
    await nextTick()
    expect(state.shownTotal.value).toBe(TOTAL)
    expect(state.rowPinning.value.top).toEqual(['total'])
  })

  it('computes rank maps over all rows, unaffected by active filters', async () => {
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => ROWS,
        layoutKey: null,
        storage: null,
      }),
    )

    const rank = state.ranks.value.get('rank')
    expect(rank).toBeTypeOf('function')
    expect(rank?.(10)).toMatchObject({ scale: 0, below: 0, others: 2 })
    expect(rank?.(20)).toMatchObject({ scale: 50 })
    expect(rank?.(30)).toMatchObject({ scale: 100 })

    const before = state.ranks.value

    // Leave only r2 (highest score) visible through a column filter.
    state.columnFilters.filters.value = [
      { id: 'name', kind: 'text', text: 'Beta', min: '', max: '' },
    ]
    await nextTick()

    expect(state.columnFilters.filteredRows.value).toEqual([ROWS[1]])
    expect(state.ranks.value).toBe(before)
    expect(state.ranks.value.get('rank')?.(10)).toMatchObject({ scale: 0 })
    expect(state.ranks.value.get('rank')?.(30)).toMatchObject({ scale: 100 })
  })

  it('drives client column filters through the table row model', async () => {
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => ROWS,
        layoutKey: null,
        storage: null,
      }),
    )

    // Columns without a filter kind are ignored.
    state.columnFilters.open('rank')
    expect(state.columnFilters.filters.value).toEqual([])

    state.columnFilters.open('group')
    const closeEvent = { preventDefault: vi.fn() } as unknown as Event
    state.columnFilters.onMenuCloseAutoFocus(closeEvent)
    expect(closeEvent.preventDefault).toHaveBeenCalled()
    expect(state.columnFilters.openId.value).toBe('group')

    state.columnFilters.filters.value = [
      { id: 'group', kind: 'text', text: 'A', min: '', max: '' },
    ]
    await nextTick()

    expect(state.data.value.map((row) => row.key)).toEqual(['r1', 'r3'])
    expect(ids(state.table.getRowModel().rows)).toEqual(['r1', 'r3'])

    state.columnFilters.filters.value = []
    await nextTick()
    expect(state.data.value.map((row) => row.key)).toEqual(['r1', 'r2', 'r3'])
    expect(ids(state.table.getRowModel().rows)).toEqual(['r1', 'r2', 'r3'])
  })

  it('toggles heatmap state, per-column heat and hidden tones through layout', () => {
    const { storage, setItem } = memoryStorage()
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => ROWS,
        layoutKey: 'heat',
        storage,
      }),
    )

    expect(state.heatEnabled.value).toBe(true)
    expect(state.columnHeat('score')).toBe(true)

    state.heatEnabled.value = false
    expect(state.layout.value.heat).toBe(false)
    expect(state.columnHeat('score')).toBe(false)
    expect(setItem).toHaveBeenLastCalledWith(
      'heat',
      JSON.stringify({ ...state.layout.value, heat: false }),
    )

    state.heatEnabled.value = true
    expect(state.columnHeat('score')).toBe(true)

    state.setColumnHeat('score', false)
    expect(state.layout.value.heatOff).toEqual(['score'])
    expect(state.columnHeat('score')).toBe(false)
    expect(state.columnHeat('share')).toBe(true)

    // Setting the same state twice does not duplicate the id.
    state.setColumnHeat('score', false)
    expect(state.layout.value.heatOff).toEqual(['score'])

    state.setColumnHeat('score', true)
    expect(state.layout.value.heatOff).toEqual([])
    expect(state.columnHeat('score')).toBe(true)

    state.hiddenTones.value = new Set([3, 1, 2])
    expect(state.layout.value.hiddenTones).toEqual([1, 2, 3])
    expect([...state.hiddenTones.value]).toEqual([1, 2, 3])

    state.hiddenTones.value = new Set([2])
    expect(state.layout.value.hiddenTones).toEqual([2])
    expect(state.isLayoutModified.value).toBe(true)
  })

  it('manages row selection, reports changes, and excludes the total row', async () => {
    const onRowSelectionChange = vi.fn()
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => ROWS,
        total: () => TOTAL,
        layoutKey: null,
        storage: null,
        onRowSelectionChange,
      }),
    )

    expect(state.rowSelection.value).toEqual({})
    expect(state.table.getRow('r1')?.getIsSelected()).toBe(false)

    state.table.toggleAllPageRowsSelected(true)
    await nextTick()
    expect(state.rowSelection.value).toEqual({ r1: true, r2: true, r3: true })
    expect(onRowSelectionChange).toHaveBeenCalled()
    expect(state.table.getRow('r1')?.getIsSelected()).toBe(true)
    expect(state.table.getRow('total')?.getIsSelected()).toBe(false)

    state.table.toggleAllPageRowsSelected(false)
    await nextTick()
    expect(state.rowSelection.value).toEqual({})

    state.table.setRowSelection({ r2: true })
    await nextTick()
    expect(state.rowSelection.value).toEqual({ r2: true })
    expect(ids(state.table.getSelectedRowModel().rows)).toEqual(['r2'])
  })

  it('accepts reactive sorting and rowSelection inputs', async () => {
    const sorting = ref([{ id: 'name', desc: false }])
    const rowSelection = ref<Record<string, boolean>>({ r1: true })
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => ROWS,
        layoutKey: null,
        storage: null,
        sorting,
        rowSelection,
      }),
    )

    expect(state.sorting.value).toEqual([{ id: 'name', desc: false }])
    expect(state.rowSelection.value).toEqual({ r1: true })

    sorting.value = [{ id: 'score', desc: true }]
    rowSelection.value = { r3: true }
    await nextTick()

    expect(state.sorting.value).toEqual([{ id: 'score', desc: true }])
    expect(state.rowSelection.value).toEqual({ r3: true })
    expect(ids(state.table.getRowModel().rows)).toEqual(['r2', 'r3', 'r1'])
  })

  it('builds placeholder rows while not ready and restores data and pinning when ready', async () => {
    const ready = ref(false)
    const blankRow = vi.fn((key: string): TestRow => ({
      key,
      name: key,
      group: '',
      score: 0,
      share: 0,
    }))
    const state = runTable(() =>
      useDataTable({
        columns: () => COLUMNS,
        rows: () => ROWS,
        total: () => TOTAL,
        layoutKey: null,
        storage: null,
        ready,
        placeholderRows: 3,
        blankRow,
      }),
    )

    expect(state.data.value.map((row) => row.key)).toEqual([
      'placeholder:0',
      'placeholder:1',
      'placeholder:2',
    ])
    expect(blankRow).toHaveBeenCalledTimes(3)
    expect(state.rowPinning.value).toEqual({ top: [], bottom: [] })
    expect(state.table.getRowModel().rows).toHaveLength(3)

    ready.value = true
    await nextTick()
    expect(state.data.value.map((row) => row.key)).toEqual([
      'total',
      'r1',
      'r2',
      'r3',
    ])
    expect(state.rowPinning.value.top).toEqual(['total'])
  })

  it('passes column sizing to TanStack and exposes tableColumns cell contexts', () => {
    const columnSizing = shallowRef<Record<string, number>>({ score: 180, name: 120 })
    const cell = vi.fn(() => 'cell')
    const columns: TableColumnDef<TestRow>[] = COLUMNS.map((column) =>
      column.id === 'rank' ? { ...column, cell } : column,
    )
    const state = runTable(() =>
      useDataTable({
        columns: () => columns,
        rows: () => ROWS,
        layoutKey: null,
        storage: null,
        columnSizing,
      }),
    )

    expect(state.table.getColumn('score')?.getSize()).toBe(180)
    expect(state.table.getColumn('name')?.getSize()).toBe(120)

    const rankColumn = state.tableColumns.value.find((column) => column.id === 'rank')
    expect(rankColumn).toBeDefined()
    expect(rankColumn?.cell).toBeTypeOf('function')
  })

  it('recomputes against reactive rows and columns changes', async () => {
    const rows = ref<TestRow[]>([...ROWS])
    const columns = ref<TableColumnDef<TestRow>[]>([...COLUMNS])
    const state = runTable(() =>
      useDataTable({
        columns,
        rows,
        layoutKey: null,
        storage: null,
      }),
    )

    expect(state.data.value).toHaveLength(3)

    rows.value = [...ROWS, { key: 'r4', name: 'Delta', group: 'B', score: 40, share: 60 }]
    await nextTick()
    expect(state.data.value.map((row) => row.key)).toEqual(['r1', 'r2', 'r3', 'r4'])

    columns.value = COLUMNS.filter((column) => column.id !== 'rank')
    await nextTick()
    expect(state.allIds.value).toEqual(['name', 'group', 'score', 'share'])
    expect(state.ranks.value.size).toBe(0)
  })
})
