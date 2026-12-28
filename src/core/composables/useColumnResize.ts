import {
  onScopeDispose,
  shallowRef,
  type Ref,
  type ShallowRef,
} from 'vue'
import { setColumnWidth, type TableLayout } from '../utils/tableLayout'

export interface ColumnResizeOptions {
  layout: Ref<TableLayout>
  save: (changes?: Partial<TableLayout>) => void
  onStart?: () => void
}

export interface ColumnResizeReturn {
  resizingId: ShallowRef<string | null>
  sized: (id: string) => boolean
  widthStyle: (id: string) => Record<string, string>
  startResize: (id: string, event: PointerEvent) => void
  fitColumn: (id: string) => void
}

/**
 * Column widths set like a spreadsheet: each header's right edge is a handle
 * dragged with pointer capture, throttled to one width update per animation
 * frame, and double-clicking it drops the fixed width so the column fits its
 * content again. Listeners and pending animation frames are released when the
 * drag ends or the scope is disposed.
 */
export function useColumnResize(options: ColumnResizeOptions): ColumnResizeReturn {
  const resizingId = shallowRef<string | null>(null)
  let cleanupActive: (() => void) | null = null

  function sized(id: string): boolean {
    return options.layout.value.widths[id] !== undefined
  }

  function widthStyle(id: string): Record<string, string> {
    const width = options.layout.value.widths[id]

    return width === undefined
      ? {}
      : { width: `${width}px`, minWidth: `${width}px`, maxWidth: `${width}px` }
  }

  function release(): void {
    cleanupActive?.()
    cleanupActive = null
  }

  function startResize(id: string, event: PointerEvent): void {
    const handle = event.currentTarget as HTMLElement | null
    const header = handle?.closest?.('th') ?? null

    if (event.button !== 0 || !handle || !header) {
      return
    }

    event.preventDefault()
    event.stopPropagation()
    release()

    const startX = event.clientX
    const startWidth = header.getBoundingClientRect().width
    const pointerId = event.pointerId
    let frame: number | null = null
    let lastX = startX
    let finished = false

    resizingId.value = id
    options.onStart?.()

    try {
      if (typeof handle.setPointerCapture === 'function') {
        handle.setPointerCapture(pointerId)
      }
    } catch {
      // Pointer capture is optional; resizing still follows the pointer.
    }

    const apply = (x: number): void => {
      options.layout.value = {
        ...options.layout.value,
        widths: setColumnWidth(
          options.layout.value.widths,
          id,
          startWidth + x - startX,
        ),
      }
    }

    const cancelFrame = (): void => {
      if (frame === null) {
        return
      }

      if (typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(frame)
      }

      frame = null
    }

    const move = (moveEvent: PointerEvent): void => {
      lastX = moveEvent.clientX

      if (frame !== null) {
        return
      }

      // One width per frame, however fast the pointer reports.
      if (typeof requestAnimationFrame === 'function') {
        frame = requestAnimationFrame(() => {
          frame = null
          apply(lastX)
        })
      } else {
        apply(lastX)
      }
    }

    const detach = (): void => {
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', end)
      handle.removeEventListener('pointercancel', end)
    }

    const finish = (save: boolean): void => {
      if (finished) {
        return
      }

      finished = true
      cancelFrame()
      detach()

      try {
        if (
          typeof handle.hasPointerCapture === 'function' &&
          handle.hasPointerCapture(pointerId) &&
          typeof handle.releasePointerCapture === 'function'
        ) {
          handle.releasePointerCapture(pointerId)
        }
      } catch {
        // Capture may already be gone when the pointer was cancelled.
      }

      if (save && lastX !== startX) {
        apply(lastX)
      }

      resizingId.value = null

      if (cleanupActive === dispose) {
        cleanupActive = null
      }

      if (save) {
        options.save({})
      }
    }

    const end = (): void => finish(true)
    const dispose = (): void => finish(false)

    cleanupActive = dispose
    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', end)
    handle.addEventListener('pointercancel', end)
  }

  function fitColumn(id: string): void {
    options.save({ widths: setColumnWidth(options.layout.value.widths, id, null) })
  }

  onScopeDispose(() => {
    release()
  })

  return { resizingId, sized, widthStyle, startResize, fitColumn }
}
