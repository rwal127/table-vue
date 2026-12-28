import { useEventListener, useResizeObserver } from '@vueuse/core'
import {
  getCurrentInstance,
  nextTick,
  onMounted,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue'

/** Below this a fitted table would show too few rows to be worth it. */
export const MIN_FIT_HEIGHT = 320

export interface UseFitToWindowOptions {
  box: MaybeRefOrGetter<HTMLElement | null>
  above: MaybeRefOrGetter<HTMLElement | null>
  enabled?: MaybeRefOrGetter<boolean>
  minHeight?: MaybeRefOrGetter<number>
}

export interface UseFitToWindowReturn {
  height: ShallowRef<number | null>
  fit: () => void
}

function pageScroller(box: HTMLElement | null): HTMLElement | null {
  for (let node = box?.parentElement ?? null; node !== null; node = node.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(node).overflowY)) {
      return node
    }
  }

  return null
}

function documentBottomInset(element: HTMLElement): number {
  let inset = Number.parseFloat(getComputedStyle(element).marginBottom) || 0

  for (
    let node = element.parentElement;
    node !== null;
    node = node.parentElement
  ) {
    const style = getComputedStyle(node)

    inset +=
      (Number.parseFloat(style.paddingBottom) || 0) +
      (Number.parseFloat(style.borderBottomWidth) || 0)

    if (node === document.body) {
      break
    }
  }

  return inset
}

/**
 * The height that keeps a self-scrolling table's own scrollbars in sight: from
 * where `box` starts, with the page scrolled to its top, down to the bottom of
 * the page area, less the room the page keeps under its content. Measured
 * again whenever the window, the page scroller or `above` changes size. Null
 * until the first measure or while disabled. SSR-safe.
 */
export function useFitToWindow(options: UseFitToWindowOptions): UseFitToWindowReturn {
  const height = shallowRef<number | null>(null)

  function fit(): void {
    if (typeof window === 'undefined') {
      return
    }

    if (!toValue(options.enabled ?? true)) {
      height.value = null

      return
    }

    const element = toValue(options.box)

    if (!element) {
      return
    }

    const page = pageScroller(element)
    const top = element.getBoundingClientRect().top + (page?.scrollTop ?? window.scrollY)
    const bottom = page
      ? page.getBoundingClientRect().bottom -
        (Number.parseFloat(getComputedStyle(page).paddingBottom) || 0)
      : window.innerHeight - documentBottomInset(element)
    // The box's own border, top and bottom.
    const minimum = toValue(options.minHeight ?? MIN_FIT_HEIGHT)
    const next = Math.max(minimum, Math.floor(bottom - top - 2))

    if (next !== height.value) {
      height.value = next
    }
  }

  if (typeof window !== 'undefined') {
    useEventListener(window, 'resize', fit, { passive: true })
    useResizeObserver(() => pageScroller(toValue(options.box)), fit)
    useResizeObserver(() => toValue(options.above), fit)

    if (getCurrentInstance() !== null) {
      onMounted(() => {
        void nextTick(fit)
      })
    }

    watch(
      () => toValue(options.enabled ?? true),
      () => {
        fit()
      },
    )
    watch(
      () => toValue(options.minHeight ?? MIN_FIT_HEIGHT),
      fit,
    )
  }

  return { height, fit }
}
