import type { TablePinSide } from '../types/table'

/**
 * A table's layout as one viewer arranged it — hidden columns, their order,
 * the columns pinned to the start or the end, the widths set by dragging a
 * column's edge, whether the total row shows and where the heat map does —
 * kept in this browser only: a per-viewer convenience, never shared state.
 * Storage can be missing, blocked or full (a private window, cleared site
 * data); every access is guarded and the table falls back to its default
 * layout then.
 */
export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export interface TableLayout {
  hidden: string[]
  /** Column ids in the viewer's order; ids missing here follow in their natural order. */
  order: string[]
  left: string[]
  right: string[]
  /** Widths the viewer dragged columns to, in pixels; the other columns fit their content. */
  widths: Record<string, number>
  /** Whether the viewer switched the total row off. */
  hideTotal: boolean
  /** Whether the heat map shows at all (the legend's switch). */
  heat: boolean
  /** The columns whose heat the viewer switched off (their menus). */
  heatOff: string[]
  /** The legend's colors the viewer switched off (1 = red … 4 = green). */
  hiddenTones: number[]
}

/** How narrow and how wide a dragged column may get. */
export const MIN_COLUMN_WIDTH = 48
export const MAX_COLUMN_WIDTH = 640

export function clampColumnWidth(width: number): number {
  return Math.round(Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, width)))
}

/** The browser's localStorage, or null where it can't be reached. */
export function browserStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

function idList(value: unknown): string[] | null {
  return Array.isArray(value)
    ? [...new Set(value.filter((id): id is string => typeof id === 'string'))]
    : null
}

function toneList(value: unknown): number[] | null {
  return Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (tone): tone is number =>
              Number.isInteger(tone) && tone >= 1 && tone <= 4,
          ),
        ),
      ].sort((a, b) => a - b)
    : null
}

function widthMap(value: unknown): Record<string, number> | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }

  return Object.fromEntries(
    Object.entries(value)
      .filter(
        (entry): entry is [string, number] =>
          typeof entry[1] === 'number' && Number.isFinite(entry[1]),
      )
      .map(([id, width]) => [id, clampColumnWidth(width)]),
  )
}

export function readTableLayout(
  storage: StorageLike | null,
  key: string,
  defaults: TableLayout,
): TableLayout {
  if (storage === null) {
    return defaults
  }

  try {
    const raw = storage.getItem(key)
    const parsed: unknown = raw === null ? null : JSON.parse(raw)

    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return defaults
    }

    const stored = parsed as Record<string, unknown>

    return {
      hidden: idList(stored.hidden) ?? defaults.hidden,
      order: idList(stored.order) ?? defaults.order,
      left: idList(stored.left) ?? defaults.left,
      right: idList(stored.right) ?? defaults.right,
      widths: widthMap(stored.widths) ?? defaults.widths,
      hideTotal:
        typeof stored.hideTotal === 'boolean'
          ? stored.hideTotal
          : defaults.hideTotal,
      heat: typeof stored.heat === 'boolean' ? stored.heat : defaults.heat,
      heatOff: idList(stored.heatOff) ?? defaults.heatOff,
      hiddenTones:
        toneList(stored.hiddenTones) ?? defaults.hiddenTones,
    }
  } catch {
    return defaults
  }
}

export function writeTableLayout(
  storage: StorageLike | null,
  key: string,
  layout: TableLayout,
): void {
  if (storage === null) {
    return
  }

  try {
    storage.setItem(key, JSON.stringify(layout))
  } catch {
    // Full or blocked: the layout lasts until the page is left.
  }
}

/** Every column id once: the stored order first, the rest in their natural order. */
export function orderedIds(
  allIds: readonly string[],
  order: readonly string[],
): string[] {
  const known = order.filter((id) => allIds.includes(id))

  return [...new Set([...known, ...allIds])]
}

/**
 * The order after dragging `from` onto `to`: the column takes the target's
 * place, so dragging right lands after it and dragging left before it.
 */
export function moveColumn(
  order: readonly string[],
  from: string,
  to: string,
): string[] {
  const fromIndex = order.indexOf(from)
  const toIndex = order.indexOf(to)

  if (fromIndex === -1 || toIndex === -1 || from === to) {
    return [...order]
  }

  const next = order.filter((id) => id !== from)
  next.splice(toIndex, 0, from)

  return next
}

/** The pinned sides after pinning `id` to one side, or unpinning it. */
export function pinColumn(
  layout: TableLayout,
  id: string,
  side: TablePinSide,
): Pick<TableLayout, 'left' | 'right'> {
  const left = layout.left.filter((pinned) => pinned !== id)
  const right = layout.right.filter((pinned) => pinned !== id)

  if (side === 'left') {
    left.push(id)
  }
  if (side === 'right') {
    right.unshift(id)
  }

  return { left, right }
}

/** The widths after setting one column's, or after letting it fit its content again (null). */
export function setColumnWidth(
  widths: Readonly<Record<string, number>>,
  id: string,
  width: number | null,
): Record<string, number> {
  const next = { ...widths }
  delete next[id]

  if (width !== null) {
    next[id] = clampColumnWidth(width)
  }

  return next
}

/** A header's box along the table, in pixels from the table's left edge. */
export interface SlotBox {
  id: string
  left: number
  right: number
}

/** The movable column whose header box holds this x, if any. */
export function slotAt(boxes: readonly SlotBox[], x: number): string | null {
  return boxes.find((box) => x >= box.left && x < box.right)?.id ?? null
}

/**
 * How far each header slides while a column is dragged over `target`, so the
 * row previews the order a drop would give (see moveColumn): the columns in
 * between step aside by the dragged column's width, and the dragged header
 * travels across them into the gap.
 */
export function previewShifts(
  ids: readonly string[],
  widths: Readonly<Record<string, number>>,
  dragged: string,
  target: string | null,
): Record<string, number> {
  const from = ids.indexOf(dragged)
  const to = target === null ? -1 : ids.indexOf(target)

  if (from === -1 || to === -1 || from === to) {
    return {}
  }

  const draggedWidth = widths[dragged] ?? 0
  const shifts: Record<string, number> = {}
  let travel = 0

  if (to > from) {
    for (let index = from + 1; index <= to; index++) {
      const id = ids[index]
      if (id === undefined) {
        continue
      }
      shifts[id] = -draggedWidth
      travel += widths[id] ?? 0
    }
    shifts[dragged] = travel
  } else {
    for (let index = to; index < from; index++) {
      const id = ids[index]
      if (id === undefined) {
        continue
      }
      shifts[id] = draggedWidth
      travel += widths[id] ?? 0
    }
    shifts[dragged] = -travel
  }

  return shifts
}
