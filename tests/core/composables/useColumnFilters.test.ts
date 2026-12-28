import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, effectScope, nextTick, ref } from 'vue'
import { useColumnFilters } from '../../../src/core'
import type { ColumnFilter, TableColumnDef, TableRowBase } from '../../../src/core'

interface Row extends TableRowBase {
  name: string
  count: number
  note: string
}

const ROWS: Row[] = [
  { key: 'a', name: 'Alpha', count: 10, note: 'first' },
  { key: 'b', name: 'Beta', count: 5, note: 'second' },
  { key: 'c', name: 'Gamma', count: 20, note: 'third' },
]

const COLUMNS: TableColumnDef<Row>[] = [
  { id: 'name', label: 'Name', filter: 'text', filterValue: (row) => row.name },
  { id: 'count', label: 'Count', filter: 'number', filterValue: (row) => row.count },
  { id: 'note', label: 'Note' },
]

function setFilter(
  state: ReturnType<typeof useColumnFilters<Row>>,
  filter: Partial<ColumnFilter> & { id: string; kind: ColumnFilter['kind'] },
) {
  state.filters.value = [
    ...state.filters.value.filter((existing) => existing.id !== filter.id),
    { text: '', min: '', max: '', ...filter },
  ]
}

afterEach(() => {
  vi.useRealTimers()
})

describe('useColumnFilters', () => {
  it('only opens filters for columns that define a filter kind', () => {
    const scope = effectScope()
    const state = scope.run(() =>
      useColumnFilters({ columns: () => COLUMNS, rows: () => ROWS }),
    )!

    state.open('note')
    expect(state.filters.value).toEqual([])
    expect(state.openId.value).toBeNull()

    state.open('name')
    expect(state.filters.value).toEqual([
      { id: 'name', kind: 'text', text: '', min: '', max: '' },
    ])
    expect(state.openId.value).toBeNull()

    // Opening again does not duplicate the chip.
    state.open('name')
    expect(state.filters.value).toHaveLength(1)
    scope.stop()
  })

  it('opens a pending filter when the menu hands focus back', () => {
    const scope = effectScope()
    const state = scope.run(() =>
      useColumnFilters({ columns: () => COLUMNS, rows: () => ROWS }),
    )!

    state.open('name')
    const event = { preventDefault: vi.fn() } as unknown as Event
    state.onMenuCloseAutoFocus(event)

    expect(event.preventDefault).toHaveBeenCalled()
    expect(state.openId.value).toBe('name')

    // No pending filter: focus is left alone.
    const second = { preventDefault: vi.fn() } as unknown as Event
    state.onMenuCloseAutoFocus(second)
    expect(second.preventDefault).not.toHaveBeenCalled()
    scope.stop()
  })

  it('opens the chip after 300ms when the menu never returns focus', () => {
    vi.useFakeTimers()
    const scope = effectScope()
    const state = scope.run(() =>
      useColumnFilters({ columns: () => COLUMNS, rows: () => ROWS }),
    )!

    state.open('count')
    vi.advanceTimersByTime(299)
    expect(state.openId.value).toBeNull()

    vi.advanceTimersByTime(1)
    expect(state.openId.value).toBe('count')
    scope.stop()
  })

  it('clears the pending timer on scope dispose', () => {
    vi.useFakeTimers()
    const scope = effectScope()
    const state = scope.run(() =>
      useColumnFilters({ columns: () => COLUMNS, rows: () => ROWS }),
    )!

    state.open('name')
    scope.stop()
    vi.advanceTimersByTime(500)

    expect(state.openId.value).toBeNull()
  })

  it('filters text and numeric rows inclusively and exposes active filters', () => {
    const scope = effectScope()
    const state = scope.run(() =>
      useColumnFilters({ columns: () => COLUMNS, rows: () => ROWS }),
    )!

    expect(state.active.value).toEqual([])
    expect(state.filteredRows.value).toEqual(ROWS)

    // Blank filters are not active.
    setFilter(state, { id: 'name', kind: 'text', text: '   ' })
    expect(state.active.value).toEqual([])
    expect(state.filteredRows.value).toEqual(ROWS)

    setFilter(state, { id: 'name', kind: 'text', text: 'a' })
    expect(state.active.value).toHaveLength(1)
    expect(state.filteredRows.value.map((row) => row.key)).toEqual(['a', 'b', 'c'])

    setFilter(state, { id: 'name', kind: 'text', text: 'BET' })
    expect(state.filteredRows.value.map((row) => row.key)).toEqual(['b'])

    setFilter(state, { id: 'name', kind: 'text', text: '' })
    setFilter(state, { id: 'count', kind: 'number', min: '10', max: '20' })
    expect(state.filteredRows.value.map((row) => row.key)).toEqual(['a', 'c'])

    setFilter(state, { id: 'count', kind: 'number', min: '6', max: '15' })
    expect(state.filteredRows.value.map((row) => row.key)).toEqual(['a'])

    setFilter(state, { id: 'count', kind: 'number', min: '6,5', max: '' })
    expect(state.filteredRows.value.map((row) => row.key)).toEqual(['a', 'c'])

    setFilter(state, { id: 'count', kind: 'number', min: 'abc', max: 'not-a-number' })
    expect(state.active.value).toEqual([])
    setFilter(state, { id: 'count', kind: 'number', min: '', max: '' })

    // Multiple filters combine with AND.
    setFilter(state, { id: 'name', kind: 'text', text: 'a' })
    setFilter(state, { id: 'count', kind: 'number', min: '15', max: '' })
    expect(state.filteredRows.value.map((row) => row.key)).toEqual(['c'])
    expect(state.active.value.map((filter) => filter.id)).toEqual([
      'name',
      'count',
    ])
    scope.stop()
  })

  it('prunes filters and open state when columns disappear or lose their filter', async () => {
    const columns = ref<TableColumnDef<Row>[]>([...COLUMNS])
    const scope = effectScope()
    const state = scope.run(() =>
      useColumnFilters({ columns, rows: () => ROWS }),
    )!

    state.open('name')
    state.onMenuCloseAutoFocus({ preventDefault: vi.fn() } as unknown as Event)
    setFilter(state, { id: 'name', kind: 'text', text: 'Al' })
    setFilter(state, { id: 'count', kind: 'number', min: '1' })
    expect(state.active.value).toHaveLength(2)

    columns.value = COLUMNS.filter((column) => column.id !== 'count')
    await nextTick()

    expect(state.filters.value.map((filter) => filter.id)).toEqual(['name'])
    expect(state.active.value.map((filter) => filter.id)).toEqual(['name'])
    expect(state.openId.value).toBe('name')

    // Removing the open column clears openId; removing its filter kind prunes it.
    columns.value = COLUMNS.map((column) =>
      column.id === 'name' ? { id: 'name', label: 'Name' } : column,
    )
    await nextTick()

    expect(state.filters.value).toEqual([])
    expect(state.openId.value).toBeNull()
    scope.stop()
  })

  it('accepts a reactive ReadonlyMap of columns and reactive rows', async () => {
    const rows = ref<Row[]>([...ROWS])
    const columns = ref(
      new Map<string, TableColumnDef<Row>>(
        COLUMNS.map((column) => [column.id, column]),
      ),
    )
    const scope = effectScope()
    const state = scope.run(() =>
      useColumnFilters({ columns, rows }),
    )!

    state.open('name')
    expect(state.filters.value[0]?.kind).toBe('text')
    setFilter(state, { id: 'name', kind: 'text', text: 'a' })
    expect(state.filteredRows.value).toHaveLength(3)

    rows.value = [
      { key: 'd', name: 'Delta', count: 1, note: '' },
      { key: 'e', name: 'Echo', count: 2, note: '' },
    ]
    await nextTick()
    expect(state.filteredRows.value.map((row) => row.key)).toEqual(['d'])

    columns.value = new Map([['count', COLUMNS[1]!]])
    await nextTick()
    expect(state.filters.value).toEqual([])
    expect(state.filteredRows.value).toEqual(rows.value)
    scope.stop()
  })

  it('works with a computed columns getter and ignores columns without filterValue gracefully', () => {
    const columns = computed<TableColumnDef<Row>[]>(() => [
      { id: 'nameless', label: 'Nameless', filter: 'text' },
      ...COLUMNS,
    ])
    const scope = effectScope()
    const state = scope.run(() =>
      useColumnFilters({ columns, rows: () => ROWS }),
    )!

    setFilter(state, { id: 'nameless', kind: 'text', text: 'x' })
    expect(state.active.value).toHaveLength(1)
    expect(state.filteredRows.value).toEqual([])
    scope.stop()
  })
})
