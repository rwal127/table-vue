import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { useScrollCues } from '../../../src/core'

function rect(width: number, height: number): DOMRect {
  return {
    x: 0,
    y: 0,
    left: 0,
    right: width,
    top: 0,
    bottom: height,
    width,
    height,
    toJSON: () => ({}),
  } as DOMRect
}

interface ScrollFixture {
  root: HTMLDivElement
  thead: HTMLTableSectionElement
  pinnedRow: HTMLTableRowElement
  setBox(input: {
    scrollLeft?: number
    clientWidth?: number
    scrollWidth?: number
    scrollTop?: number
    clientHeight?: number
    scrollHeight?: number
    offsetHeight?: number
    offsetWidth?: number
  }): void
}

function makeScrollFixture(): ScrollFixture {
  const root = document.createElement('div')
  const table = document.createElement('table')
  const thead = document.createElement('thead')
  const tbody = document.createElement('tbody')
  const pinnedRow = document.createElement('tr')
  pinnedRow.dataset.pinned = 'top'
  pinnedRow.appendChild(document.createElement('td'))
  tbody.appendChild(pinnedRow)
  table.append(thead, tbody)
  root.appendChild(table)
  document.body.append(root)

  thead.getBoundingClientRect = () => rect(300, 48)
  pinnedRow.getBoundingClientRect = () => rect(300, 32)

  const values = {
    scrollLeft: 0,
    clientWidth: 200,
    scrollWidth: 500,
    scrollTop: 0,
    clientHeight: 300,
    scrollHeight: 800,
    offsetHeight: 315,
    offsetWidth: 215,
  }
  for (const key of Object.keys(values) as Array<keyof typeof values>) {
    Object.defineProperty(root, key, {
      configurable: true,
      get: () => values[key],
      set: (next: number) => {
        values[key] = next
      },
    })
  }

  return {
    root,
    thead,
    pinnedRow,
    setBox: (input) => {
      Object.assign(values, input)
    },
  }
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

describe('useScrollCues', () => {
  it('starts with empty cues and reports overflow flags plus measurements', () => {
    const fixture = makeScrollFixture()
    const scope = effectScope()
    const { cues, update } = scope.run(() =>
      useScrollCues({ root: () => fixture.root }),
    )!

    expect(cues.value).toEqual({
      left: false,
      right: false,
      up: false,
      down: false,
      header: 0,
      top: 0,
      scrollbar: 0,
      gutter: 0,
    })

    fixture.setBox({ scrollLeft: 10 })
    update()

    expect(cues.value).toEqual({
      left: true,
      right: true,
      up: false,
      down: true,
      header: 48,
      top: 80,
      scrollbar: 15,
      gutter: 15,
    })
    scope.stop()
  })

  it('keeps fractional header and total measurements unrounded', () => {
    const fixture = makeScrollFixture()
    fixture.thead.getBoundingClientRect = () => rect(300, 47.5)
    fixture.pinnedRow.getBoundingClientRect = () => rect(300, 31.25)
    const scope = effectScope()
    const { cues, update } = scope.run(() =>
      useScrollCues({ root: ref(fixture.root) }),
    )!

    update()

    expect(cues.value.header).toBe(47.5)
    expect(cues.value.top).toBe(78.75)
    scope.stop()
  })

  it('clears all four overflow flags at the edges and keeps identity when unchanged', () => {
    const fixture = makeScrollFixture()
    fixture.setBox({
      scrollLeft: 0,
      clientWidth: 500,
      scrollWidth: 500,
      scrollTop: 0,
      clientHeight: 800,
      scrollHeight: 800,
      offsetHeight: 800,
      offsetWidth: 500,
    })
    const scope = effectScope()
    const { cues, update } = scope.run(() =>
      useScrollCues({ root: () => fixture.root }),
    )!

    update()
    expect(cues.value.left).toBe(false)
    expect(cues.value.right).toBe(false)
    expect(cues.value.up).toBe(false)
    expect(cues.value.down).toBe(false)
    expect(cues.value.scrollbar).toBe(0)
    expect(cues.value.gutter).toBe(0)

    const first = cues.value
    update()
    expect(cues.value).toBe(first)

    fixture.setBox({ scrollLeft: 300 })
    update()
    expect(cues.value).not.toBe(first)
    expect(cues.value.left).toBe(true)
    expect(cues.value.right).toBe(false)
    scope.stop()
  })

  it('ignores a missing root and tolerates root changes', async () => {
    const fixture = makeScrollFixture()
    const root = ref<HTMLElement | null>(null)
    const scope = effectScope()
    const { cues, update } = scope.run(() =>
      useScrollCues({ root }),
    )!

    expect(() => update()).not.toThrow()
    expect(cues.value.header).toBe(0)

    root.value = fixture.root
    await nextTick()
    update()
    expect(cues.value.header).toBe(48)

    root.value = null
    await nextTick()
    const previous = cues.value
    update()
    expect(cues.value).toBe(previous)
    scope.stop()
  })

  it('updates on scroll events and resize observer callbacks', async () => {
    const fixture = makeScrollFixture()
    const observers: Array<{
      callback: ResizeObserverCallback
      targets: Element[]
    }> = []
    class ResizeObserverStub {
      targets: Element[] = []

      constructor(private callback: ResizeObserverCallback) {
        observers.push({ callback: this.callback, targets: this.targets })
      }

      observe(target: Element) {
        this.targets.push(target)
      }

      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', ResizeObserverStub)
    const root = ref<HTMLElement | null>(fixture.root)
    const scope = effectScope()
    const { cues } = scope.run(() => useScrollCues({ root }))!

    await nextTick()
    fixture.setBox({ scrollLeft: 20 })
    fixture.root.dispatchEvent(new Event('scroll'))
    expect(cues.value.left).toBe(true)

    fixture.thead.getBoundingClientRect = () => rect(300, 60)
    const observer = observers[0]
    expect(observer?.targets).toContain(fixture.root)
    observer?.callback([], {} as ResizeObserver)
    expect(cues.value.header).toBe(60)

    scope.stop()
  })
})
