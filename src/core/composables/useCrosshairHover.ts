import {
  shallowRef,
  toValue,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue'

export interface UseCrosshairHoverOptions {
  visualIds: MaybeRefOrGetter<readonly string[]>
  rowIdAt: (index: number) => string | null | undefined
  disabled?: MaybeRefOrGetter<boolean>
}

export interface UseCrosshairHoverReturn {
  hoveredRowId: ShallowRef<string | null>
  hoveredColumnId: ShallowRef<string | null>
  onPointerOver: (event: PointerEvent) => void
  clearHover: () => void
}

/**
 * Tracks the row and column under the pointer for a crosshair highlight. Cells
 * spanning more than one column (the empty-state row) clear the hover, and
 * hover updates are suppressed while `disabled` is true (drag or resize).
 */
export function useCrosshairHover(
  options: UseCrosshairHoverOptions,
): UseCrosshairHoverReturn {
  const hoveredRowId = shallowRef<string | null>(null)
  const hoveredColumnId = shallowRef<string | null>(null)

  function clearHover(): void {
    hoveredRowId.value = null
    hoveredColumnId.value = null
  }

  function onPointerOver(event: PointerEvent): void {
    if (toValue(options.disabled ?? false)) {
      return
    }

    const target = event.target
    const cell =
      target !== null &&
      typeof target === 'object' &&
      'closest' in target &&
      typeof target.closest === 'function'
        ? (target as Element).closest<HTMLTableCellElement>('td, th')
        : null

    // The "no data" row is one cell across the table: nothing to cross.
    if (cell === null || cell.colSpan > 1) {
      clearHover()

      return
    }

    hoveredColumnId.value = toValue(options.visualIds)[cell.cellIndex] ?? null

    if (cell.tagName === 'TD') {
      const row = cell.parentElement as HTMLTableRowElement | null
      const index = row?.sectionRowIndex ?? -1

      hoveredRowId.value =
        index >= 0 ? (options.rowIdAt(index) ?? null) : null
    } else {
      hoveredRowId.value = null
    }
  }

  return { hoveredRowId, hoveredColumnId, onPointerOver, clearHover }
}
