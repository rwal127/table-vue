import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref, shallowRef } from 'vue'
import { useColumnResize } from '../../../src/core'
import type { TableLayout } from '../../../src/core'

const LAYOUT: TableLayout = {
  hidden: [],
  order: [],
  left: [],
  right: [],
  widths: {},
  hideTotal: false,
  heat: true,
  heatOff: [],
  hiddenTones: [],
}

interface ResizeFixture {
  handle: HTMLElement
  header: HTMLTableCellElement
  startEvent: (input?: {
    button?: number
    clientX?: number
    pointerId?: number
  }) => PointerEvent & {
    preventDefault: ReturnType<typeof vi.fn>
    stopPropagation: ReturnType<typeof vi.fn>
  }
}

function makeFixture(width = 100): ResizeFixture {
  const table = document.createElement('table')
  const thead = document.createElement('thead')
  const row = document.createElement('tr')
  const header = document.createElement('th')
  const handle = document.createElement('div')
  header.appendChild(handle)
  row.appendChild(header)
  thead.appendChild(row)
  table.appendChild(thead)
  document.body.append(table)
  header.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      right: width,
      top: 0,
      bottom: 40,
      width,
      height: 40,
      toJSON: () => ({}),
    }) as DOMRect

  return {
    handle,
    header,
    startEvent: (input = {}) => {
      const preventDefault = vi.fn()
      const stopPropagation = vi.fn()
      return {
        button: input.button ?? 0,
        clientX: input.clientX ?? 100,
        pointerId: input.pointerId ?? 1,
        currentTarget: handle,
        preventDefault,
        stopPropagation,
      } as unknown as PointerEvent & {
        preventDefault: ReturnType<typeof vi.fn>
        stopPropagation: ReturnType<typeof vi.fn>
      }
    },
  }
}

function pointerEvent(type: string, clientX: number): PointerEvent {
  const event = new Event(type)
  Object.defineProperty(event, 'clientX', { value: clientX })
  return event as unknown as PointerEvent
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('useColumnResize', () => {
  it('reports sized widths and width styles from the layout', () => {
    const layout = shallowRef<TableLayout>({
      ...LAYOUT,
      widths: { score: 180, tiny: 2, huge: 9000 },
    })
    const save = vi.fn()
    const scope = effectScope()
    const resize = scope.run(() => useColumnResize({ layout, save }))!

    expect(resize.resizingId.value).toBeNull()
    expect(resize.sized('score')).toBe(true)
    expect(resize.sized('missing')).toBe(false)
    expect(resize.widthStyle('score')).toEqual({
      width: '180px',
      minWidth: '180px',
      maxWidth: '180px',
    })
    expect(resize.widthStyle('missing')).toEqual({})

    scope.stop()
  })

  it('fits a column by clearing its width through save', () => {
    const layout = shallowRef<TableLayout>({
      ...LAYOUT,
      widths: { score: 180, name: 120 },
    })
    const save = vi.fn((changes?: Partial<TableLayout>) => {
      layout.value = { ...layout.value, ...changes }
    })
    const scope = effectScope()
    const resize = scope.run(() => useColumnResize({ layout, save }))!

    resize.fitColumn('score')

    expect(save).toHaveBeenCalledWith({ widths: { name: 120 } })
    expect(layout.value.widths).toEqual({ name: 120 })
    expect(resize.sized('score')).toBe(false)
    scope.stop()
  })

  it('ignores non-primary buttons and events without a header handle', () => {
    const layout = shallowRef<TableLayout>(LAYOUT)
    const save = vi.fn()
    const onStart = vi.fn()
    const scope = effectScope()
    const resize = scope.run(() => useColumnResize({ layout, save, onStart }))!
    const fixture = makeFixture()

    const rightClick = fixture.startEvent({ button: 2 })
    resize.startResize('score', rightClick)
    expect(rightClick.preventDefault).not.toHaveBeenCalled()
    expect(onStart).not.toHaveBeenCalled()
    expect(resize.resizingId.value).toBeNull()

    const detached = fixture.startEvent()
    ;(detached as { currentTarget: unknown }).currentTarget = document.createElement('div')
    resize.startResize('score', detached)
    expect(onStart).not.toHaveBeenCalled()
    scope.stop()
  })

  it('resizes with pointer capture, throttles updates per frame and saves on pointerup', () => {
    const layout = shallowRef<TableLayout>({
      ...LAYOUT,
      widths: { name: 100 },
    })
    const save = vi.fn((changes?: Partial<TableLayout>) => {
      layout.value = { ...layout.value, ...changes }
    })
    const onStart = vi.fn()
    const capture = vi.fn()
    const release = vi.fn()
    const captured = { value: true }
    const fixture = makeFixture(100)
    Object.defineProperty(fixture.handle, 'setPointerCapture', {
      configurable: true,
      value: capture,
    })
    Object.defineProperty(fixture.handle, 'hasPointerCapture', {
      configurable: true,
      value: () => captured.value,
    })
    Object.defineProperty(fixture.handle, 'releasePointerCapture', {
      configurable: true,
      value: (id: number) => {
        captured.value = false
        release(id)
      },
    })

    const frames = new Map<number, FrameRequestCallback>()
    let nextFrame = 1
    const request = vi.fn((callback: FrameRequestCallback) => {
      const id = nextFrame++
      frames.set(id, callback)
      return id
    })
    const cancel = vi.fn((id: number) => {
      frames.delete(id)
    })
    vi.stubGlobal('requestAnimationFrame', request)
    vi.stubGlobal('cancelAnimationFrame', cancel)

    const scope = effectScope()
    const resize = scope.run(() => useColumnResize({ layout, save, onStart }))!

    const start = fixture.startEvent({ clientX: 100, pointerId: 7 })
    resize.startResize('score', start)

    expect(start.preventDefault).toHaveBeenCalled()
    expect(start.stopPropagation).toHaveBeenCalled()
    expect(onStart).toHaveBeenCalledOnce()
    expect(capture).toHaveBeenCalledWith(7)
    expect(resize.resizingId.value).toBe('score')

    // Two pointer moves in one frame schedule only one update and keep latest X.
    fixture.handle.dispatchEvent(pointerEvent('pointermove', 140))
    fixture.handle.dispatchEvent(pointerEvent('pointermove', 170))
    expect(request).toHaveBeenCalledTimes(1)
    expect(layout.value.widths.score).toBeUndefined()

    const [id, callback] = [...frames.entries()][0] ?? []
    expect(id).toBeDefined()
    frames.delete(id!)
    callback?.(16)
    expect(layout.value.widths).toEqual({ name: 100, score: 170 })
    expect(layout.value.widths.name).toBe(100)
    expect(save).not.toHaveBeenCalled()

    // Further drag clamps to the maximum width.
    fixture.handle.dispatchEvent(pointerEvent('pointermove', 2000))
    const [maxId, maxCallback] = [...frames.entries()][0] ?? []
    frames.delete(maxId!)
    maxCallback?.(32)
    expect(layout.value.widths.score).toBe(640)

    // A pending frame is cancelled on pointerup and the last pointer position applies.
    fixture.handle.dispatchEvent(pointerEvent('pointermove', 230))
    expect(request).toHaveBeenCalledTimes(3)
    const pendingFrame = [...frames.keys()][0]
    fixture.handle.dispatchEvent(pointerEvent('pointerup', 230))
    expect(cancel).toHaveBeenCalledWith(pendingFrame)
    expect(release).toHaveBeenCalledWith(7)
    expect(layout.value.widths.score).toBe(230)
    expect(resize.resizingId.value).toBeNull()
    expect(save).toHaveBeenCalledWith({})
    expect(save).toHaveBeenCalledTimes(1)

    // Listeners were removed: further pointer events do nothing.
    fixture.handle.dispatchEvent(pointerEvent('pointermove', 10))
    expect(request).toHaveBeenCalledTimes(3)
    scope.stop()
  })

  it('clamps resize widths to the minimum and guards missing pointer capture', () => {
    const layout = shallowRef<TableLayout>(LAYOUT)
    const save = vi.fn()
    const fixture = makeFixture(100)
    Object.defineProperty(fixture.handle, 'setPointerCapture', {
      configurable: true,
      value: undefined,
    })
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0)
      return 1
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const scope = effectScope()
    const resize = scope.run(() =>
      useColumnResize({ layout, save, onStart: vi.fn() }),
    )!

    expect(() => resize.startResize('score', fixture.startEvent({ clientX: 100 }))).not.toThrow()
    fixture.handle.dispatchEvent(pointerEvent('pointermove', -1000))
    expect(layout.value.widths.score).toBe(48)

    fixture.handle.dispatchEvent(pointerEvent('pointercancel', -1000))
    expect(resize.resizingId.value).toBeNull()
    expect(save).toHaveBeenCalledOnce()
    scope.stop()
  })

  it('cleans up listeners and animation frames on scope dispose without saving', () => {
    const layout = shallowRef<TableLayout>(LAYOUT)
    const save = vi.fn()
    const fixture = makeFixture(100)
    const cancel = vi.fn()
    vi.stubGlobal('requestAnimationFrame', () => 42)
    vi.stubGlobal('cancelAnimationFrame', cancel)
    const scope = effectScope()
    const resize = scope.run(() =>
      useColumnResize({ layout, save, onStart: vi.fn() }),
    )!

    resize.startResize('score', fixture.startEvent())
    fixture.handle.dispatchEvent(pointerEvent('pointermove', 150))
    expect(resize.resizingId.value).toBe('score')

    scope.stop()

    expect(cancel).toHaveBeenCalledWith(42)
    expect(resize.resizingId.value).toBeNull()
    expect(save).not.toHaveBeenCalled()
    expect(layout.value.widths).toEqual({})
  })

  it('responds to reactive layout width changes', async () => {
    const layout = ref<TableLayout>(LAYOUT)
    const scope = effectScope()
    const resize = scope.run(() =>
      useColumnResize({ layout, save: vi.fn() }),
    )!

    expect(resize.sized('score')).toBe(false)

    layout.value = { ...layout.value, widths: { score: 220 } }
    await nextTick()
    expect(resize.sized('score')).toBe(true)
    expect(resize.widthStyle('score')).toEqual({
      width: '220px',
      minWidth: '220px',
      maxWidth: '220px',
    })
    scope.stop()
  })
})
