import {
  computed,
  nextTick,
  onScopeDispose,
  shallowRef,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue'
import {
  moveColumn,
  previewShifts,
  slotAt,
  type SlotBox,
} from '../utils/tableLayout'

export interface ColumnDragOptions {
  table: () => HTMLTableElement | null
  /** The header cells, in the order the columns show. */
  headers: () => HTMLElement[]
  /** Every shown column, in the order it shows. */
  visualIds: MaybeRefOrGetter<readonly string[]>
  /** The shown columns that may move (pinned ones don't). */
  movableIds: MaybeRefOrGetter<readonly string[]>
  /** The stored order a move rearranges. */
  order: MaybeRefOrGetter<readonly string[]>
  /** A column was dropped: the order after the move. */
  onReorder: (order: string[]) => void
  /** A drag begins (the table drops its hover band then). */
  onStart: () => void
}

export interface ColumnDragReturn {
  draggedId: ShallowRef<string | null>
  dragActive: ComputedRef<boolean>
  shifts: ComputedRef<Record<string, number>>
  startDrag: (id: string, event: DragEvent) => void
  endDrag: () => void
  onDragover: (event: DragEvent) => void
  onDrop: (event: DragEvent) => void
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }

  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function animate(
  element: HTMLElement,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): void {
  if (typeof element.animate !== 'function') {
    return
  }

  try {
    element.animate(keyframes, options)
  } catch {
    // Older engines or test DOMs may reject the animation.
  }
}

/**
 * Dragging a column header to another place. While dragged, the movable
 * headers slide aside (`shifts`) to preview the drop while pinned columns stay
 * put. On drop, the order changes and body cells slide into place (FLIP) with
 * the moved column flashing, unless the viewer prefers reduced motion.
 */
export function useColumnDrag(options: ColumnDragOptions): ColumnDragReturn {
  const draggedId = shallowRef<string | null>(null)
  const hoveredId = shallowRef<string | null>(null)
  let slotBoxes: SlotBox[] = []
  let slotWidths: Record<string, number> = {}

  const dragActive = computed(() => draggedId.value !== null)
  const shifts = computed<Record<string, number>>(() =>
    draggedId.value === null
      ? {}
      : previewShifts(
          slotBoxes.map((box) => box.id),
          slotWidths,
          draggedId.value,
          hoveredId.value,
        ),
  )

  function startDrag(id: string, event: DragEvent): void {
    const table = options.table()
    const headers = options.headers()
    const visualIds = toValue(options.visualIds)

    if (table === null || headers.length !== visualIds.length) {
      event.preventDefault()

      return
    }

    const origin = table.getBoundingClientRect().left
    const movable = new Set(toValue(options.movableIds))
    const boxes: SlotBox[] = []
    const widths: Record<string, number> = {}

    visualIds.forEach((columnId, index) => {
      if (!movable.has(columnId)) {
        return
      }

      const header = headers[index]

      if (header === undefined) {
        return
      }

      const box = header.getBoundingClientRect()

      boxes.push({ id: columnId, left: box.left - origin, right: box.right - origin })
      widths[columnId] = box.width
    })

    slotBoxes = boxes
    slotWidths = widths
    options.onStart()
    draggedId.value = id
    hoveredId.value = id

    const transfer = event.dataTransfer

    if (transfer) {
      transfer.effectAllowed = 'move'
      transfer.setData('text/plain', id)

      const current = event.currentTarget as HTMLElement | null
      const header = current?.closest?.('th') ?? null

      if (header && typeof transfer.setDragImage === 'function') {
        transfer.setDragImage(header, 0, 0)
      }
    }
  }

  function endDrag(): void {
    draggedId.value = null
    hoveredId.value = null
    slotBoxes = []
    slotWidths = {}
  }

  function onDragover(event: DragEvent): void {
    const dragged = draggedId.value
    const table = options.table()

    if (dragged === null || table === null) {
      return
    }

    event.preventDefault()

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move'
    }

    const visualIds = toValue(options.visualIds)
    const movable = toValue(options.movableIds)

    // Over a pinned column — or a column scrolling under one — nothing moves.
    const overPinned = options.headers().some((header, index) => {
      const columnId = visualIds[index]

      if (columnId !== undefined && movable.includes(columnId)) {
        return false
      }

      const box = header.getBoundingClientRect()

      return event.clientX >= box.left && event.clientX < box.right
    })
    const next = overPinned
      ? null
      : (slotAt(slotBoxes, event.clientX - table.getBoundingClientRect().left) ??
        hoveredId.value)

    if (next !== hoveredId.value) {
      hoveredId.value = next
    }
  }

  function onDrop(event: DragEvent): void {
    if (draggedId.value === null) {
      return
    }

    event.preventDefault()

    const from = draggedId.value
    const to = hoveredId.value

    if (to === null || to === from) {
      endDrag()

      return
    }

    const before = new Map<HTMLElement, number>()
    const table = options.table()

    if (table !== null) {
      table.querySelectorAll<HTMLElement>('tbody td').forEach((cell) => {
        before.set(cell, cell.getBoundingClientRect().left)
      })
    }

    options.onReorder(moveColumn(toValue(options.order), from, to))
    endDrag()
    void nextTick(() => settleAfterDrop(before, from))
  }

  function settleAfterDrop(before: Map<HTMLElement, number>, movedId: string): void {
    if (prefersReducedMotion()) {
      return
    }

    before.forEach((left, cell) => {
      if (!cell.isConnected) {
        return
      }

      const delta = left - cell.getBoundingClientRect().left

      if (Math.abs(delta) > 0.5) {
        animate(
          cell,
          [{ translate: `${delta}px` }, { translate: '0px' }],
          { duration: 200, easing: 'ease-out' },
        )
      }
    })

    const visualIds = toValue(options.visualIds)
    const index = visualIds.indexOf(movedId)

    if (index === -1) {
      return
    }

    const table = options.table()

    if (table === null) {
      return
    }

    const rows = [...table.querySelectorAll<HTMLElement>('tbody tr')]
    const flash: Keyframe[] = [
      {
        outline: '2px solid color-mix(in oklab, currentColor 60%, transparent)',
        outlineOffset: '-2px',
      },
      { outline: '2px solid transparent', outlineOffset: '-2px' },
    ]
    const headers = options.headers()
    const cells: Array<HTMLElement | undefined> = [
      headers[index],
      ...rows.map((row) => {
        const child = row.children[index]

        return child instanceof HTMLElement ? child : undefined
      }),
    ]

    cells.forEach((cell) => {
      if (cell) {
        animate(cell, flash, { duration: 600, easing: 'ease-out' })
      }
    })
  }

  onScopeDispose(() => {
    endDrag()
  })

  return { draggedId, dragActive, shifts, startDrag, endDrag, onDragover, onDrop }
}
