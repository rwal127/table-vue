import { describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { useTableLayout } from '../../../src/core'
import type { StorageLike, TableLayout } from '../../../src/core'

const DEFAULTS: TableLayout = {
  hidden: [],
  order: [],
  left: ['name'],
  right: [],
  widths: {},
  hideTotal: false,
  heat: true,
  heatOff: [],
  hiddenTones: [],
}

function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map<string, string>(Object.entries(initial))
  const getItem = vi.fn((key: string) => items.get(key) ?? null)
  const setItem = vi.fn((key: string, value: string) => {
    items.set(key, value)
  })
  const storage: StorageLike = { getItem, setItem }

  return { storage, items, getItem, setItem }
}

describe('useTableLayout', () => {
  it('reads a stored layout under the key and reports modification', () => {
    const stored: TableLayout = {
      ...DEFAULTS,
      hidden: ['calls'],
      order: ['b', 'a'],
      widths: { a: 120 },
      heat: false,
      hiddenTones: [2],
    }
    const { storage, getItem } = memoryStorage({ table: JSON.stringify(stored) })
    const state = useTableLayout({ key: 'table', defaults: DEFAULTS, storage })

    expect(getItem).toHaveBeenCalledWith('table')
    expect(state.layout.value).toEqual(stored)
    expect(state.isModified.value).toBe(true)
  })

  it('uses a fresh copy of defaults when nothing is stored', () => {
    const { storage } = memoryStorage()
    const state = useTableLayout({ key: 'table', defaults: DEFAULTS, storage })

    expect(state.layout.value).toEqual(DEFAULTS)
    expect(state.isModified.value).toBe(false)
    expect(state.layout.value).not.toBe(DEFAULTS)
    expect(state.layout.value.hidden).not.toBe(DEFAULTS.hidden)
    expect(state.layout.value.widths).not.toBe(DEFAULTS.widths)
  })

  it('save merges partial changes and writes them to storage', () => {
    const { storage, items } = memoryStorage()
    const state = useTableLayout({ key: 'table', defaults: DEFAULTS, storage })

    state.save({ widths: { score: 150 }, hideTotal: true })

    expect(state.layout.value.widths).toEqual({ score: 150 })
    expect(state.layout.value.hideTotal).toBe(true)
    expect(state.layout.value.left).toEqual(['name'])
    expect(state.isModified.value).toBe(true)
    expect(JSON.parse(items.get('table') ?? '{}')).toEqual(state.layout.value)
  })

  it('reset restores a fresh copy of defaults and persists when a key exists', () => {
    const { storage, items, setItem } = memoryStorage()
    const state = useTableLayout({ key: 'table', defaults: DEFAULTS, storage })

    state.save({ hidden: ['calls'], widths: { calls: 200 }, heat: false })
    expect(state.isModified.value).toBe(true)

    state.reset()

    expect(state.layout.value).toEqual(DEFAULTS)
    expect(state.layout.value).not.toBe(DEFAULTS)
    expect(state.layout.value.hidden).not.toBe(DEFAULTS.hidden)
    expect(state.isModified.value).toBe(false)
    expect(setItem).toHaveBeenCalledTimes(2)
    expect(JSON.parse(items.get('table') ?? '{}')).toEqual(DEFAULTS)
  })

  it('a null or empty key disables reading, writing and resetting storage', () => {
    const { storage, getItem, setItem } = memoryStorage({
      table: JSON.stringify({ ...DEFAULTS, hidden: ['calls'] }),
    })

    const nullState = useTableLayout({ key: null, defaults: DEFAULTS, storage })
    expect(nullState.layout.value).toEqual(DEFAULTS)
    nullState.save({ hideTotal: true })
    nullState.reset()

    const emptyState = useTableLayout({ key: '', defaults: DEFAULTS, storage })
    expect(emptyState.layout.value).toEqual(DEFAULTS)
    emptyState.save({ hideTotal: true })
    emptyState.reset()

    expect(getItem).not.toHaveBeenCalled()
    expect(setItem).not.toHaveBeenCalled()
  })

  it('storage: null disables persistence while an omitted storage uses browserStorage', () => {
    const { storage, getItem, setItem } = memoryStorage()
    vi.stubGlobal('window', { localStorage: storage })

    const disabled = useTableLayout({ key: 'table', defaults: DEFAULTS, storage: null })
    disabled.save({ hideTotal: true })
    expect(getItem).not.toHaveBeenCalled()
    expect(setItem).not.toHaveBeenCalled()

    const browser = useTableLayout({ key: 'browser', defaults: DEFAULTS })
    browser.save({ hideTotal: true })
    expect(storage.getItem).toHaveBeenCalledWith('browser')
    expect(storage.setItem).toHaveBeenCalledWith(
      'browser',
      JSON.stringify({ ...DEFAULTS, hideTotal: true }),
    )

    vi.unstubAllGlobals()
  })

  it('reloads when the reactive key changes, including switching to a disabled key', async () => {
    const first: TableLayout = { ...DEFAULTS, hidden: ['one'], heat: false }
    const second: TableLayout = { ...DEFAULTS, order: ['two'], left: [], hiddenTones: [4] }
    const { storage } = memoryStorage({
      first: JSON.stringify(first),
      second: JSON.stringify(second),
    })
    const key = ref<string | null>('first')
    const state = useTableLayout({ key, defaults: DEFAULTS, storage })

    expect(state.layout.value).toEqual(first)

    key.value = 'second'
    await nextTick()
    expect(state.layout.value).toEqual(second)

    key.value = null
    await nextTick()
    expect(state.layout.value).toEqual(DEFAULTS)

    key.value = ''
    await nextTick()
    expect(state.layout.value).toEqual(DEFAULTS)
  })

  it('treats a throwing storage as no storage and falls back to defaults', () => {
    const throwing: StorageLike = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('full')
      },
    }
    const state = useTableLayout({ key: 'table', defaults: DEFAULTS, storage: throwing })

    expect(state.layout.value).toEqual(DEFAULTS)
    expect(() => state.save({ hideTotal: true })).not.toThrow()
    expect(() => state.reset()).not.toThrow()
  })
})
