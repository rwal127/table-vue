import { afterEach, describe, expect, it } from 'vitest'
import { effectScope, ref } from 'vue'
import { useCrosshairHover } from '../../../src/core'

interface HoverFixture {
  table: HTMLTableElement
  headers: HTMLTableCellElement[]
  cells: HTMLTableCellElement[]
  emptyCell: HTMLTableCellElement
}

function makeTable(): HoverFixture {
  const table = document.createElement('table')
  const thead = document.createElement('thead')
  const headRow = document.createElement('tr')
  const headers = ['h1', 'h2', 'h3'].map(() => {
    const th = document.createElement('th')
    headRow.appendChild(th)
    return th
  })
  const tbody = document.createElement('tbody')
  const row = document.createElement('tr')
  const cells = ['c1', 'c2', 'c3'].map(() => {
    const td = document.createElement('td')
    row.appendChild(td)
    return td
  })
  const emptyRow = document.createElement('tr')
  const emptyCell = document.createElement('td')
  emptyCell.colSpan = 3
  emptyRow.appendChild(emptyCell)
  thead.appendChild(headRow)
  tbody.append(row, emptyRow)
  table.append(thead, tbody)
  document.body.append(table)

  return { table, headers, cells, emptyCell }
}

function pointerOver(target: Element | null): PointerEvent {
  return { target } as unknown as PointerEvent
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('useCrosshairHover', () => {
  it('sets the hovered column and row for body cells and headers', () => {
    const fixture = makeTable()
    const visualIds = ref(['name', 'calls', 'score'])
    const scope = effectScope()
    const hover = scope.run(() =>
      useCrosshairHover({
        visualIds,
        rowIdAt: (index) => ['r1', 'r2'][index] ?? null,
      }),
    )!

    hover.onPointerOver(pointerOver(fixture.cells[1] ?? null))
    expect(hover.hoveredColumnId.value).toBe('calls')
    expect(hover.hoveredRowId.value).toBe('r1')

    // A header cell sets the column but no row.
    hover.onPointerOver(pointerOver(fixture.headers[2] ?? null))
    expect(hover.hoveredColumnId.value).toBe('score')
    expect(hover.hoveredRowId.value).toBeNull()

    // Another body cell in the second data row.
    const secondRowCell = document.createElement('td')
    const secondRow = document.createElement('tr')
    const third = document.createElement('td')
    secondRow.append(secondRowCell, document.createElement('td'), third)
    fixture.table
      .querySelector('tbody')
      ?.insertBefore(secondRow, fixture.emptyCell.parentElement)
    hover.onPointerOver(pointerOver(third))
    expect(hover.hoveredColumnId.value).toBe('score')
    expect(hover.hoveredRowId.value).toBe('r2')
    scope.stop()
  })

  it('clears the hover over spanning cells and non-cell targets', () => {
    const fixture = makeTable()
    const scope = effectScope()
    const hover = scope.run(() =>
      useCrosshairHover({
        visualIds: ['a', 'b', 'c'],
        rowIdAt: (index) => `row-${index}`,
      }),
    )!

    hover.onPointerOver(pointerOver(fixture.cells[0] ?? null))
    expect(hover.hoveredRowId.value).toBe('row-0')
    expect(hover.hoveredColumnId.value).toBe('a')

    // The empty-state row spans all columns: nothing to cross.
    hover.onPointerOver(pointerOver(fixture.emptyCell))
    expect(hover.hoveredRowId.value).toBeNull()
    expect(hover.hoveredColumnId.value).toBeNull()

    hover.onPointerOver(pointerOver(fixture.cells[1] ?? null))
    expect(hover.hoveredColumnId.value).toBe('b')

    hover.onPointerOver(pointerOver(fixture.table))
    expect(hover.hoveredRowId.value).toBeNull()
    expect(hover.hoveredColumnId.value).toBeNull()

    hover.onPointerOver(pointerOver(null))
    expect(hover.hoveredRowId.value).toBeNull()
    scope.stop()
  })

  it('suppresses hover updates while disabled is true and resumes reactively', () => {
    const fixture = makeTable()
    const disabled = ref(true)
    const scope = effectScope()
    const hover = scope.run(() =>
      useCrosshairHover({
        visualIds: ['a', 'b', 'c'],
        rowIdAt: () => 'r1',
        disabled,
      }),
    )!

    hover.onPointerOver(pointerOver(fixture.cells[1] ?? null))
    expect(hover.hoveredRowId.value).toBeNull()
    expect(hover.hoveredColumnId.value).toBeNull()

    disabled.value = false
    hover.onPointerOver(pointerOver(fixture.cells[2] ?? null))
    expect(hover.hoveredColumnId.value).toBe('c')
    expect(hover.hoveredRowId.value).toBe('r1')

    // Enabling disabled does not wipe existing hover; new pointer events are ignored.
    disabled.value = true
    hover.onPointerOver(pointerOver(fixture.cells[0] ?? null))
    expect(hover.hoveredColumnId.value).toBe('c')
    expect(hover.hoveredRowId.value).toBe('r1')

    hover.clearHover()
    expect(hover.hoveredColumnId.value).toBeNull()
    expect(hover.hoveredRowId.value).toBeNull()
    scope.stop()
  })

  it('updates reactively when visualIds changes and normalizes missing row ids', () => {
    const fixture = makeTable()
    const visualIds = ref<string[]>(['a', 'b', 'c'])
    const scope = effectScope()
    const hover = scope.run(() =>
      useCrosshairHover({
        visualIds,
        rowIdAt: () => undefined,
      }),
    )!

    visualIds.value = ['x', 'y', 'z']
    hover.onPointerOver(pointerOver(fixture.cells[1] ?? null))
    expect(hover.hoveredColumnId.value).toBe('y')
    expect(hover.hoveredRowId.value).toBeNull()

    // Out-of-range cellIndex yields null.
    const resetCell = document.createElement('td')
    const row = document.createElement('tr')
    row.appendChild(resetCell)
    fixture.table.querySelector('tbody')?.appendChild(row)
    Object.defineProperty(resetCell, 'cellIndex', { value: 99 })
    hover.onPointerOver(pointerOver(resetCell))
    expect(hover.hoveredColumnId.value).toBeNull()
    expect(hover.hoveredRowId.value).toBeNull()
    scope.stop()
  })
})
