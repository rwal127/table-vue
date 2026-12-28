import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  browserStorage,
  clampColumnWidth,
  MAX_COLUMN_WIDTH,
  MIN_COLUMN_WIDTH,
  moveColumn,
  orderedIds,
  pinColumn,
  previewShifts,
  readTableLayout,
  setColumnWidth,
  slotAt,
  writeTableLayout,
} from '../../src/core'
import type { StorageLike, TableLayout } from '../../src/core'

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

function memoryStorage(initial: Record<string, string> = {}): StorageLike {
  const items = new Map<string, string>(Object.entries(initial))

  return {
    getItem: (key) => (items.has(key) ? (items.get(key) ?? null) : null),
    setItem: (key, value) => {
      items.set(key, value)
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('tableLayout', () => {
  it('clamps and rounds widths between the allowed bounds', () => {
    expect(MIN_COLUMN_WIDTH).toBe(48)
    expect(MAX_COLUMN_WIDTH).toBe(640)
    expect(clampColumnWidth(10)).toBe(MIN_COLUMN_WIDTH)
    expect(clampColumnWidth(900)).toBe(MAX_COLUMN_WIDTH)
    expect(clampColumnWidth(72.6)).toBe(73)
    expect(clampColumnWidth(MIN_COLUMN_WIDTH)).toBe(MIN_COLUMN_WIDTH)
    expect(clampColumnWidth(MAX_COLUMN_WIDTH)).toBe(MAX_COLUMN_WIDTH)
  })

  it('no storage, nothing stored or a broken value gives the default layout', () => {
    expect(readTableLayout(null, 'k', DEFAULTS)).toEqual(DEFAULTS)
    expect(readTableLayout(memoryStorage(), 'k', DEFAULTS)).toEqual(DEFAULTS)
    expect(readTableLayout(memoryStorage({ k: '{not json' }), 'k', DEFAULTS)).toEqual(DEFAULTS)
    expect(readTableLayout(memoryStorage({ k: '["calls"]' }), 'k', DEFAULTS)).toEqual(DEFAULTS)
    expect(readTableLayout(memoryStorage({ k: 'null' }), 'k', DEFAULTS)).toEqual(DEFAULTS)
  })

  it('a stored layout keeps its string ids once each and fills what it lacks from the defaults', () => {
    const storage = memoryStorage({
      k: '{"hidden":["calls",7,"calls"],"order":["col_3","name"],"right":["col_4"]}',
    })

    expect(readTableLayout(storage, 'k', DEFAULTS)).toEqual({
      hidden: ['calls'],
      order: ['col_3', 'name'],
      left: ['name'],
      right: ['col_4'],
      widths: {},
      hideTotal: false,
      heat: true,
      heatOff: [],
      hiddenTones: [],
    })
  })

  it('the heat map shows unless switched off, as a whole or column by column', () => {
    const stored = readTableLayout(
      memoryStorage({ k: '{"heat":false,"heatOff":["calls",3,"calls"]}' }),
      'k',
      DEFAULTS,
    )

    expect(stored.heat).toBe(false)
    expect(stored.heatOff).toEqual(['calls'])
    expect(
      readTableLayout(
        memoryStorage({ k: '{"hiddenTones":[4,1,1,9,"2",2.5]}' }),
        'k',
        DEFAULTS,
      ).hiddenTones,
    ).toEqual([1, 4])
    expect(
      readTableLayout(memoryStorage({ k: '{"heat":"no"}' }), 'k', DEFAULTS).heat,
    ).toBe(true)
  })

  it('the total row stays shown unless the viewer switched it off', () => {
    expect(
      readTableLayout(memoryStorage({ k: '{"hideTotal":true}' }), 'k', DEFAULTS)
        .hideTotal,
    ).toBe(true)
    expect(
      readTableLayout(memoryStorage({ k: '{"hideTotal":"yes"}' }), 'k', DEFAULTS)
        .hideTotal,
    ).toBe(false)
    expect(readTableLayout(memoryStorage({ k: '{}' }), 'k', DEFAULTS).hideTotal).toBe(
      false,
    )
  })

  it('stored widths keep their numbers, within the bounds a column may be dragged to', () => {
    const storage = memoryStorage({
      k: '{"widths":{"name":180.4,"calls":"wide","col_3":2,"col_4":9000}}',
    })

    expect(readTableLayout(storage, 'k', DEFAULTS).widths).toEqual({
      name: 180,
      col_3: MIN_COLUMN_WIDTH,
      col_4: MAX_COLUMN_WIDTH,
    })
    expect(
      readTableLayout(memoryStorage({ k: '{"widths":[120]}' }), 'k', DEFAULTS).widths,
    ).toEqual({})
    expect(
      readTableLayout(memoryStorage({ k: '{"widths":{"a":null}}' }), 'k', DEFAULTS).widths,
    ).toEqual({})
  })

  it('a column takes a width, and fitting it to its content again drops the width', () => {
    const widths = setColumnWidth({ name: 200 }, 'calls', 72.6)

    expect(widths).toEqual({ name: 200, calls: 73 })
    expect(setColumnWidth(widths, 'calls', 10)).toEqual({
      name: 200,
      calls: MIN_COLUMN_WIDTH,
    })
    expect(setColumnWidth(widths, 'name', null)).toEqual({ calls: 73 })
    expect(widths).toEqual({ name: 200, calls: 73 })
  })

  it('a storage that throws is the same as none, and the layout round-trips', () => {
    const throwing: StorageLike = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('full')
      },
    }
    expect(readTableLayout(throwing, 'k', DEFAULTS)).toEqual(DEFAULTS)
    expect(() => writeTableLayout(throwing, 'k', DEFAULTS)).not.toThrow()

    const storage = memoryStorage()
    const layout: TableLayout = {
      hidden: ['groups'],
      order: ['calls', 'name'],
      left: [],
      right: ['col_3'],
      widths: { name: 160 },
      hideTotal: true,
      heat: false,
      heatOff: ['processed'],
      hiddenTones: [2],
    }
    writeTableLayout(storage, 'k', layout)
    expect(readTableLayout(storage, 'k', DEFAULTS)).toEqual(layout)
    expect(() => writeTableLayout(null, 'k', layout)).not.toThrow()
  })

  it('browserStorage guards missing or blocked localStorage', () => {
    vi.stubGlobal('window', undefined)
    expect(browserStorage()).toBeNull()

    vi.stubGlobal('window', {
      get localStorage(): StorageLike {
        throw new Error('blocked')
      },
    })
    expect(browserStorage()).toBeNull()

    const storage = memoryStorage()
    vi.stubGlobal('window', { localStorage: storage })
    expect(browserStorage()).toBe(storage)
  })

  it('the stored order comes first, unknown ids drop out and new columns follow in their natural order', () => {
    expect(orderedIds(['name', 'calls', 'col_1', 'col_2'], [])).toEqual([
      'name',
      'calls',
      'col_1',
      'col_2',
    ])
    expect(
      orderedIds(['name', 'calls', 'col_1', 'col_2'], ['col_2', 'gone', 'name']),
    ).toEqual(['col_2', 'name', 'calls', 'col_1'])
    expect(orderedIds(['a', 'b'], ['a', 'a', 'b'])).toEqual(['a', 'b'])
  })

  it('a dragged column takes the place of the one it is dropped on', () => {
    const order = ['a', 'b', 'c', 'd']

    expect(moveColumn(order, 'a', 'c')).toEqual(['b', 'c', 'a', 'd'])
    expect(moveColumn(order, 'd', 'b')).toEqual(['a', 'd', 'b', 'c'])
    expect(moveColumn(order, 'b', 'b')).toEqual(order)
    expect(moveColumn(order, 'x', 'b')).toEqual(order)
    expect(moveColumn(order, 'b', 'x')).toEqual(order)
    expect(order).toEqual(['a', 'b', 'c', 'd'])
  })

  it('pinning moves a column to one side only, and unpinning frees it', () => {
    const layout: TableLayout = {
      ...DEFAULTS,
      left: ['name'],
      right: ['col_9'],
    }

    expect(pinColumn(layout, 'calls', 'left')).toEqual({
      left: ['name', 'calls'],
      right: ['col_9'],
    })
    expect(pinColumn(layout, 'name', 'right')).toEqual({
      left: [],
      right: ['name', 'col_9'],
    })
    expect(pinColumn(layout, 'col_9', false)).toEqual({
      left: ['name'],
      right: [],
    })
    expect(layout.left).toEqual(['name'])
    expect(layout.right).toEqual(['col_9'])
  })

  it('the slot under the pointer is the movable header whose box holds it', () => {
    const boxes = [
      { id: 'a', left: 0, right: 100 },
      { id: 'b', left: 100, right: 160 },
    ]

    expect(slotAt(boxes, 0)).toBe('a')
    expect(slotAt(boxes, 99.5)).toBe('a')
    expect(slotAt(boxes, 100)).toBe('b')
    expect(slotAt(boxes, 160)).toBeNull()
    expect(slotAt(boxes, -5)).toBeNull()
    expect(slotAt([], 10)).toBeNull()
  })

  it('the preview slides the headers to where a drop would put them', () => {
    const ids = ['a', 'b', 'c', 'd']
    const widths: Record<string, number> = { a: 100, b: 60, c: 80, d: 50 }

    // a over c: b and c step left by a's width, a travels right across them.
    expect(previewShifts(ids, widths, 'a', 'c')).toEqual({
      b: -100,
      c: -100,
      a: 140,
    })
    // d over b: b and c step right by d's width, d travels left across them.
    expect(previewShifts(ids, widths, 'd', 'b')).toEqual({
      b: 50,
      c: 50,
      d: -140,
    })
    expect(previewShifts(ids, widths, 'b', 'b')).toEqual({})
    expect(previewShifts(ids, widths, 'b', null)).toEqual({})
    expect(previewShifts(ids, widths, 'x', 'b')).toEqual({})

    // The previewed places are exactly the ones moveColumn gives.
    const left = (order: readonly string[]): Record<string, number> =>
      Object.fromEntries(
        order.map((id, index) => [
          id,
          order
            .slice(0, index)
            .reduce((sum, other) => sum + (widths[other] ?? 0), 0),
        ]),
      )
    for (const [from, to] of [
      ['a', 'c'],
      ['d', 'b'],
      ['a', 'd'],
      ['c', 'a'],
    ] as const) {
      const before = left(ids)
      const after = left(moveColumn(ids, from, to))
      const shifts = previewShifts(ids, widths, from, to)
      for (const id of ids) {
        expect((before[id] ?? 0) + (shifts[id] ?? 0)).toBe(after[id] ?? 0)
      }
    }
  })
})
