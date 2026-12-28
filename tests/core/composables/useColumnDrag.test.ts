import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { useColumnDrag } from '../../../src/core'

function rect(left: number, width: number, height = 40): DOMRect {
  return {
    x: left,
    y: 0,
    left,
    right: left + width,
    top: 0,
    bottom: height,
    width,
    height,
    toJSON: () => ({}),
  } as DOMRect
}

interface DragFixture {
  table: HTMLTableElement
  headers: HTMLElement[]
  cells: HTMLElement[]
  dragover: (clientX: number) => void
  drop: () => void
}

function makeFixture(ids: string[], width = 100): DragFixture {
  const table = document.createElement('table')
  const thead = document.createElement('thead')
  const headRow = document.createElement('tr')
  const headers = ids.map((id) => {
    const th = document.createElement('th')
    th.dataset.id = id
    headRow.appendChild(th)
    return th
  })
  thead.appendChild(headRow)
  const tbody = document.createElement('tbody')
  const row = document.createElement('tr')
  const cells = ids.map((id) => {
    const td = document.createElement('td')
    td.dataset.id = id
    row.appendChild(td)
    return td
  })
  tbody.appendChild(row)
  table.append(thead, tbody)
  document.body.append(table)

  table.getBoundingClientRect = () => rect(0, ids.length * width, 80)
  headers.forEach((header, index) => {
    header.getBoundingClientRect = () => rect(index * width, width)
  })

  const state = { clientX: 0 }
  return {
    table,
    headers,
    cells,
    dragover: (clientX: number) => {
      state.clientX = clientX
    },
    drop: () => {},
  }
}

function dragEvent(input: {
  clientX?: number
  currentTarget?: EventTarget | null
  dataTransfer?: Record<string, unknown> | null
}): DragEvent & { preventDefault: ReturnType<typeof vi.fn> } {
  const preventDefault = vi.fn()
  return {
    preventDefault,
    clientX: input.clientX ?? 0,
    currentTarget: input.currentTarget ?? null,
    dataTransfer:
      input.dataTransfer === null
        ? null
        : {
            effectAllowed: 'none',
            dropEffect: 'none',
            setData: vi.fn(),
            setDragImage: vi.fn(),
            ...input.dataTransfer,
          },
  } as unknown as DragEvent & { preventDefault: ReturnType<typeof vi.fn> }
}

function stubAnimate(element: Element): ReturnType<typeof vi.fn> {
  const animate = vi.fn()
  Object.defineProperty(element, 'animate', {
    configurable: true,
    writable: true,
    value: animate,
  })
  return animate
}

function stubMatchMedia(matches: boolean) {
  const listener = vi.fn(() => ({ matches }) as MediaQueryList)
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: listener,
  })
  return listener
}

const originalMatchMedia = window.matchMedia

afterEach(() => {
  document.body.innerHTML = ''
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: originalMatchMedia,
  })
})

describe('useColumnDrag', () => {
  it('startDrag measures movable headers, sets drag state and configures dataTransfer', () => {
    const fixture = makeFixture(['a', 'b', 'c'])
    const visualIds = ref(['a', 'b', 'c'])
    const movableIds = ref(['a', 'b', 'c'])
    const order = ref(['a', 'b', 'c'])
    const onStart = vi.fn()
    const onReorder = vi.fn()
    const scope = effectScope()
    const drag = scope.run(() =>
      useColumnDrag({
        table: () => fixture.table,
        headers: () => fixture.headers,
        visualIds,
        movableIds,
        order,
        onReorder,
        onStart,
      }),
    )!

    const event = dragEvent({
      currentTarget: fixture.headers[0] ?? null,
    })

    drag.startDrag('a', event)

    const transfer = event.dataTransfer as unknown as {
      effectAllowed: string
      setData: ReturnType<typeof vi.fn>
      setDragImage: ReturnType<typeof vi.fn>
    }
    expect(onStart).toHaveBeenCalledOnce()
    expect(drag.draggedId.value).toBe('a')
    expect(drag.dragActive.value).toBe(true)
    expect(drag.shifts.value).toEqual({})
    expect(transfer.effectAllowed).toBe('move')
    expect(transfer.setData).toHaveBeenCalledWith('text/plain', 'a')
    expect(transfer.setDragImage).toHaveBeenCalledWith(fixture.headers[0], 0, 0)

    drag.onDragover(dragEvent({ clientX: 120 }))
    expect(drag.shifts.value).toEqual({ b: -100, a: 100 })

    scope.stop()
  })

  it('rejects a drag when the table is missing', () => {
    const fixture = makeFixture(['a', 'b'])
    const scope = effectScope()
    const drag = scope.run(() =>
      useColumnDrag({
        table: () => null,
        headers: () => fixture.headers,
        visualIds: ref(['a', 'b']),
        movableIds: ref(['a', 'b']),
        order: ref(['a', 'b']),
        onReorder: vi.fn(),
        onStart: vi.fn(),
      }),
    )!

    const missingTable = dragEvent({ currentTarget: fixture.headers[0] ?? null })
    drag.startDrag('a', missingTable)
    expect(missingTable.preventDefault).toHaveBeenCalled()
    expect(drag.dragActive.value).toBe(false)
    scope.stop()
  })

  it('rejects a drag when header count differs from visual ids', () => {
    const fixture = makeFixture(['a', 'b'])
    const scope = effectScope()
    const drag = scope.run(() =>
      useColumnDrag({
        table: () => fixture.table,
        headers: () => fixture.headers,
        visualIds: ref(['a', 'b', 'c']),
        movableIds: ref(['a', 'b', 'c']),
        order: ref(['a', 'b', 'c']),
        onReorder: vi.fn(),
        onStart: vi.fn(),
      }),
    )!
    const event = dragEvent({ currentTarget: fixture.headers[0] ?? null })

    drag.startDrag('a', event)

    expect(event.preventDefault).toHaveBeenCalled()
    expect(drag.dragActive.value).toBe(false)
    scope.stop()
  })

  it('blocks hover over pinned columns and empty space', () => {
    const fixture = makeFixture(['a', 'b', 'p'])
    const visualIds = ref(['a', 'b', 'p'])
    const movableIds = ref(['a', 'b'])
    const onReorder = vi.fn()
    const scope = effectScope()
    const drag = scope.run(() =>
      useColumnDrag({
        table: () => fixture.table,
        headers: () => fixture.headers,
        visualIds,
        movableIds,
        order: ref(['a', 'b', 'p']),
        onReorder,
        onStart: vi.fn(),
      }),
    )!

    drag.startDrag('a', dragEvent({ currentTarget: fixture.headers[0] ?? null }))

    // Over movable b: preview shifts.
    const overB = dragEvent({ clientX: 150 })
    drag.onDragover(overB)
    expect(overB.preventDefault).toHaveBeenCalled()
    expect(drag.shifts.value).toEqual({ b: -100, a: 100 })

    // Over pinned p: nothing moves.
    drag.onDragover(dragEvent({ clientX: 250 }))
    expect(drag.shifts.value).toEqual({})

    // Over empty space beyond every header: nothing moves.
    drag.onDragover(dragEvent({ clientX: 1000 }))
    expect(drag.shifts.value).toEqual({})

    // Drop over pinned/empty does not reorder.
    const drop = dragEvent({})
    drag.onDrop(drop)
    expect(onReorder).not.toHaveBeenCalled()
    expect(drag.dragActive.value).toBe(false)
    scope.stop()
  })

  it('onDragover does nothing when no drag is active', () => {
    const fixture = makeFixture(['a', 'b'])
    const scope = effectScope()
    const drag = scope.run(() =>
      useColumnDrag({
        table: () => fixture.table,
        headers: () => fixture.headers,
        visualIds: ref(['a', 'b']),
        movableIds: ref(['a', 'b']),
        order: ref(['a', 'b']),
        onReorder: vi.fn(),
        onStart: vi.fn(),
      }),
    )!
    const event = dragEvent({ clientX: 150 })

    drag.onDragover(event)

    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(drag.shifts.value).toEqual({})
    scope.stop()
  })

  it('drops onto a movable column, reorders and runs FLIP plus flash animations', async () => {
    const fixture = makeFixture(['a', 'b', 'c'])
    const visualIds = ref(['a', 'b', 'c'])
    const order = ref(['a', 'b', 'c'])
    const onReorder = vi.fn((next: string[]) => {
      order.value = next
      visualIds.value = next
    })
    const scope = effectScope()
    const drag = scope.run(() =>
      useColumnDrag({
        table: () => fixture.table,
        headers: () => fixture.headers,
        visualIds,
        movableIds: ref(['a', 'b', 'c']),
        order,
        onReorder,
        onStart: vi.fn(),
      }),
    )!
    stubMatchMedia(false)

    // Body cells slide from an old position to a new one.
    let moved = false
    const cellAnimates = fixture.cells.map((cell, index) => {
      cell.getBoundingClientRect = () => rect(moved && index === 0 ? 0 : 100, 100)
      return stubAnimate(cell)
    })
    const headerAnimates = fixture.headers.map((header) => stubAnimate(header))

    drag.startDrag('a', dragEvent({ currentTarget: fixture.headers[0] ?? null }))
    drag.onDragover(dragEvent({ clientX: 150 }))
    const drop = dragEvent({})
    drag.onDrop(drop)
    moved = true

    expect(drop.preventDefault).toHaveBeenCalled()
    expect(onReorder).toHaveBeenCalledWith(['b', 'a', 'c'])
    expect(drag.dragActive.value).toBe(false)
    expect(drag.shifts.value).toEqual({})

    await nextTick()
    expect(cellAnimates[0]).toHaveBeenCalledOnce()
    expect(cellAnimates[0]).toHaveBeenCalledWith(
      [{ translate: '100px' }, { translate: '0px' }],
      { duration: 200, easing: 'ease-out' },
    )
    // Flash runs on the moved header at its new index 1 and each row cell.
    expect(headerAnimates[1]).toHaveBeenCalledOnce()
    expect(cellAnimates[1]).toHaveBeenCalledOnce()
    scope.stop()
  })

  it('skips animations when reduced motion is requested or animate is unavailable', async () => {
    const fixture = makeFixture(['a', 'b'])
    const scope = effectScope()
    const order = ref(['a', 'b'])
    const drag = scope.run(() =>
      useColumnDrag({
        table: () => fixture.table,
        headers: () => fixture.headers,
        visualIds: ref(['a', 'b']),
        movableIds: ref(['a', 'b']),
        order,
        onReorder: (next) => {
          order.value = next
        },
        onStart: vi.fn(),
      }),
    )!
    stubMatchMedia(true)
    const headerAnimates = fixture.headers.map((header) => stubAnimate(header))
    const cellAnimates = fixture.cells.map((cell) => stubAnimate(cell))

    drag.startDrag('a', dragEvent({ currentTarget: fixture.headers[0] ?? null }))
    drag.onDragover(dragEvent({ clientX: 150 }))
    drag.onDrop(dragEvent({}))
    await nextTick()

    expect(headerAnimates[1]).not.toHaveBeenCalled()
    expect(cellAnimates[0]).not.toHaveBeenCalled()

    // Missing animate method is guarded.
    stubMatchMedia(false)
    fixture.headers.forEach((header) => {
      Object.defineProperty(header, 'animate', {
        configurable: true,
        writable: true,
        value: undefined,
      })
    })
    fixture.cells.forEach((cell) => {
      Object.defineProperty(cell, 'animate', {
        configurable: true,
        writable: true,
        value: undefined,
      })
    })
    drag.startDrag('b', dragEvent({ currentTarget: fixture.headers[1] ?? null }))
    drag.onDragover(dragEvent({ clientX: 20 }))
    expect(() => drag.onDrop(dragEvent({}))).not.toThrow()
    await nextTick()
    scope.stop()
  })

  it('drop on the dragged column itself or without a drag only ends without reordering', () => {
    const fixture = makeFixture(['a', 'b'])
    const onReorder = vi.fn()
    const scope = effectScope()
    const drag = scope.run(() =>
      useColumnDrag({
        table: () => fixture.table,
        headers: () => fixture.headers,
        visualIds: ref(['a', 'b']),
        movableIds: ref(['a', 'b']),
        order: ref(['a', 'b']),
        onReorder,
        onStart: vi.fn(),
      }),
    )!

    drag.onDrop(dragEvent({}))
    expect(onReorder).not.toHaveBeenCalled()

    drag.startDrag('a', dragEvent({ currentTarget: fixture.headers[0] ?? null }))
    // Hover stays on itself.
    drag.onDrop(dragEvent({}))
    expect(onReorder).not.toHaveBeenCalled()
    expect(drag.dragActive.value).toBe(false)
    scope.stop()
  })

  it('endDrag clears drag state and onScopeDispose tears down', () => {
    const fixture = makeFixture(['a', 'b'])
    const scope = effectScope()
    const drag = scope.run(() =>
      useColumnDrag({
        table: () => fixture.table,
        headers: () => fixture.headers,
        visualIds: ref(['a', 'b']),
        movableIds: ref(['a', 'b']),
        order: ref(['a', 'b']),
        onReorder: vi.fn(),
        onStart: vi.fn(),
      }),
    )!

    drag.startDrag('a', dragEvent({ currentTarget: fixture.headers[0] ?? null }))
    expect(drag.draggedId.value).toBe('a')

    drag.endDrag()
    expect(drag.draggedId.value).toBeNull()
    expect(drag.dragActive.value).toBe(false)

    drag.startDrag('a', dragEvent({ currentTarget: fixture.headers[0] ?? null }))
    scope.stop()
    expect(drag.draggedId.value).toBeNull()
  })
})
