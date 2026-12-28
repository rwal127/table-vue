import { useEventListener, useResizeObserver } from '@vueuse/core'
import {
  shallowRef,
  toValue,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue'

export interface ScrollCues {
  left: boolean
  right: boolean
  up: boolean
  down: boolean
  /**
   * The header's height: as tall as its longest name wraps, so the pinned
   * total sticks under it at this offset rather than at an assumed one.
   */
  header: number
  /** Where the scrolling rows start: under the header and the pinned total. */
  top: number
  /** The horizontal scrollbar's height: the fades stop above it. */
  scrollbar: number
  /**
   * The vertical scrollbar's width. Columns pinned to the right end stick
   * left of it, so the right fade has to sit this much further in.
   */
  gutter: number
}

export interface UseScrollCuesOptions {
  root: MaybeRefOrGetter<HTMLElement | null>
}

export interface UseScrollCuesReturn {
  cues: ShallowRef<ScrollCues>
  update: () => void
}

function emptyCues(): ScrollCues {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    header: 0,
    top: 0,
    scrollbar: 0,
    gutter: 0,
  }
}

/**
 * Which edges of a scrolling table have more of it behind them, for a
 * darkening fade on each, kept up to date as the table scrolls or resizes.
 * `root` is the scrolling element, which may come and go.
 */
export function useScrollCues(options: UseScrollCuesOptions): UseScrollCuesReturn {
  const cues = shallowRef<ScrollCues>(emptyCues())

  function update(): void {
    const element = toValue(options.root)

    if (element === null) {
      return
    }

    // Unrounded: the total row sticks at exactly the header's height, and the
    // top cue starts exactly where the total row ends.
    const header =
      element.querySelector<HTMLElement>('thead')?.getBoundingClientRect().height ?? 0
    const pinnedTotal =
      element
        .querySelector<HTMLElement>('tbody > tr[data-pinned="top"]')
        ?.getBoundingClientRect().height ?? 0
    const next: ScrollCues = {
      left: element.scrollLeft > 1,
      right: element.scrollLeft + element.clientWidth < element.scrollWidth - 1,
      up: element.scrollTop > 1,
      down: element.scrollTop + element.clientHeight < element.scrollHeight - 1,
      header,
      top: header + pinnedTotal,
      scrollbar: element.offsetHeight - element.clientHeight,
      gutter: element.offsetWidth - element.clientWidth,
    }

    if (JSON.stringify(next) !== JSON.stringify(cues.value)) {
      cues.value = next
    }
  }

  useEventListener(options.root, 'scroll', update, { passive: true })
  useResizeObserver(options.root, update)

  return { cues, update }
}
