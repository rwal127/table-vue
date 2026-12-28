import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { MIN_FIT_HEIGHT, useFitToWindow } from '../../../src/core'

function rect(top: number, bottom: number): DOMRect {
  return {
    x: 0,
    y: top,
    left: 0,
    right: 300,
    top,
    bottom,
    width: 300,
    height: bottom - top,
    toJSON: () => ({}),
  } as DOMRect
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

describe('useFitToWindow', () => {
  it('computes available height down to the window with the default 320px floor', () => {
    const box = document.createElement('div')
    document.body.append(box)
    box.getBoundingClientRect = () => rect(100, 300)
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      writable: true,
      value: 700,
    })
    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      writable: true,
      value: 0,
    })

    const scope = effectScope()
    const { height, fit } = scope.run(() =>
      useFitToWindow({ box: () => box, above: () => null }),
    )!

    expect(height.value).toBeNull()
    fit()
    expect(height.value).toBe(598)

    // Floor applies when the remaining room is tiny.
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      writable: true,
      value: 200,
    })
    fit()
    expect(height.value).toBe(MIN_FIT_HEIGHT)
    scope.stop()
  })

  it('subtracts ancestor bottom insets when the document is the scroller', () => {
    const wrapper = document.createElement('div')
    wrapper.style.paddingBottom = '8px'
    wrapper.style.borderBottomWidth = '3px'
    wrapper.style.borderBottomStyle = 'solid'
    const box = document.createElement('div')
    box.style.marginBottom = '12px'
    wrapper.append(box)
    document.body.append(wrapper)
    document.body.style.paddingBottom = '20px'
    box.getBoundingClientRect = () => rect(100, 300)
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      writable: true,
      value: 700,
    })
    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      writable: true,
      value: 0,
    })

    const scope = effectScope()
    const { height, fit } = scope.run(() =>
      useFitToWindow({ box: () => box, above: () => null }),
    )!

    fit()
    // bottom = 700 - (12 + 8 + 3 + 20) = 657; floor(657 - 100 - 2) = 555.
    expect(height.value).toBe(555)
    scope.stop()
  })

  it('measures against the nearest vertical scroll ancestor and its padding', () => {
    const page = document.createElement('div')
    page.style.overflowY = 'auto'
    page.style.paddingBottom = '10px'
    page.scrollTop = 50
    page.getBoundingClientRect = () => rect(0, 600)
    const box = document.createElement('div')
    page.appendChild(box)
    document.body.append(page)
    box.getBoundingClientRect = () => rect(150, 500)

    const scope = effectScope()
    const { height, fit } = scope.run(() =>
      useFitToWindow({ box, above: null }),
    )!

    fit()
    // top = 150 + 50 = 200; bottom = 600 - 10; floor(590 - 200 - 2) = 388.
    expect(height.value).toBe(388)
    scope.stop()
  })

  it('honors custom minHeight and enabled, refitting when they change', async () => {
    const box = document.createElement('div')
    document.body.append(box)
    box.getBoundingClientRect = () => rect(100, 200)
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      writable: true,
      value: 400,
    })
    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      writable: true,
      value: 0,
    })

    const enabled = ref(true)
    const minHeight = ref(400)
    const scope = effectScope()
    const { height, fit } = scope.run(() =>
      useFitToWindow({ box: () => box, above: () => null, enabled, minHeight }),
    )!

    fit()
    expect(height.value).toBe(400)

    enabled.value = false
    await nextTick()
    expect(height.value).toBeNull()

    enabled.value = true
    minHeight.value = 500
    await nextTick()
    await nextTick()
    expect(height.value).toBe(500)
    scope.stop()
  })

  it('updates on window resize and observes the scroller and toolbar', async () => {
    const page = document.createElement('div')
    page.style.overflowY = 'scroll'
    page.scrollTop = 0
    page.getBoundingClientRect = () => rect(0, 600)
    const box = document.createElement('div')
    const above = document.createElement('div')
    page.append(above, box)
    document.body.append(page)
    box.getBoundingClientRect = () => rect(100, 200)
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      writable: true,
      value: 500,
    })

    const observers: Array<{ callback: ResizeObserverCallback; targets: Element[] }> = []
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

    const scope = effectScope()
    const { height, fit } = scope.run(() =>
      useFitToWindow({ box: () => box, above: () => above }),
    )!

    fit()
    // top = 100, bottom = 600 -> 498
    expect(height.value).toBe(498)

    box.getBoundingClientRect = () => rect(150, 300)
    window.dispatchEvent(new Event('resize'))
    expect(height.value).toBe(448)

    const targets = observers.flatMap((observer) => observer.targets)
    expect(targets).toContain(page)
    expect(targets).toContain(above)

    box.getBoundingClientRect = () => rect(200, 300)
    const pageObserver = observers.find((observer) =>
      observer.targets.includes(page),
    )
    pageObserver?.callback([], {} as ResizeObserver)
    expect(height.value).toBe(398)

    box.getBoundingClientRect = () => rect(50, 300)
    const aboveObserver = observers.find((observer) =>
      observer.targets.includes(above),
    )
    aboveObserver?.callback([], {} as ResizeObserver)
    expect(height.value).toBe(548)
    scope.stop()
  })

  it('is SSR-safe when window is undefined', () => {
    vi.stubGlobal('window', undefined)
    const box = document.createElement('div')
    const scope = effectScope()
    const { height, fit } = scope.run(() =>
      useFitToWindow({ box: () => box, above: () => null }),
    )!

    expect(() => fit()).not.toThrow()
    expect(height.value).toBeNull()
    scope.stop()
    vi.unstubAllGlobals()
  })
})
