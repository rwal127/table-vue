/* eslint-disable vue/one-component-per-file */
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import type { TableCellContext, TableRowBase } from '../../src/core'
import { provideTableI18n } from '../../src/core'
import { heatCell } from '../../src/nuxt-ui/utils/heatCell'
import type { HeatCellOptions } from '../../src/nuxt-ui/utils/heatCell'
import { useHeatColumns } from '../../src/nuxt-ui/composables/useHeatColumns'

function mountCell(options: HeatCellOptions) {
  const Cell = defineComponent({
    name: 'HeatCellHost',
    setup() {
      return () => heatCell(options)
    },
  })

  return mount(Cell)
}

function baseOptions(overrides: Partial<HeatCellOptions> = {}): HeatCellOptions {
  return {
    count: 10,
    countLabel: '10',
    share: 50,
    polarity: 'positive',
    fixed: false,
    heat: true,
    hiddenTones: new Set<number>(),
    ...overrides,
  }
}

interface Row extends TableRowBase {
  name: string
  count: number
  share: number | null
}

const ROW: Row = { key: 'a', name: 'Alpha', count: 1234, share: 50 }

const CONTEXT: TableCellContext = {
  fixed: false,
  heat: true,
  hiddenTones: new Set<number>(),
  rank: null,
}

describe('heatCell', () => {
  it('tints a positive share by its 25-point step and shows the share', () => {
    const wrapper = mountCell(baseOptions({ count: 10, share: 80, title: 'Hover' }))

    const root = wrapper.element as HTMLElement
    expect(root.style.backgroundColor).toBe(
      'var(--vt-heat-4, var(--heat-4))',
    )
    expect(root.style.color).toBe('var(--vt-heat-text, var(--heat-text))')
    expect(root.getAttribute('title')).toBe('Hover')
    expect(root.className).toContain('tabular-nums')
    expect(root.className).not.toContain('ring-default')
    expect(root.textContent).toContain('10')
    expect(root.textContent).toContain('80%')

    const share = wrapper.findAll('span')[1]
    expect(share?.text()).toBe('80%')
    expect(share?.classes()).toContain('@max-[5rem]:hidden')
    expect(root.className).not.toContain('@container')
    expect(root.className).toContain('min-w-24')
  })

  it('uses a size container when the viewer fixed the width', () => {
    const wrapper = mountCell(baseOptions({ fixed: true }))

    const root = wrapper.element as HTMLElement
    expect(root.classList.contains('@container')).toBe(true)
    expect(root.classList.contains('min-w-24')).toBe(false)
  })

  it('flips the color for negative polarity and uses grey for neutral', () => {
    const negativeHigh = mountCell(
      baseOptions({ share: 80, polarity: 'negative' }),
    )
    expect((negativeHigh.element as HTMLElement).style.backgroundColor).toBe(
      'var(--vt-heat-1, var(--heat-1))',
    )

    const negativeLow = mountCell(
      baseOptions({ share: 20, polarity: 'negative' }),
    )
    expect((negativeLow.element as HTMLElement).style.backgroundColor).toBe(
      'var(--vt-heat-4, var(--heat-4))',
    )

    const neutral = mountCell(baseOptions({ share: 80, polarity: 'neutral' }))
    expect((neutral.element as HTMLElement).style.backgroundColor).toBe(
      'var(--vt-heat-neutral, var(--heat-neutral))',
    )
  })

  it('keeps an empty count as an outline with no tint or title', () => {
    const wrapper = mountCell(
      baseOptions({ count: 0, countLabel: '0', share: 0, title: 'Hidden' }),
    )

    const root = wrapper.element as HTMLElement
    expect(root.style.backgroundColor).toBe('')
    expect(root.className).toContain('ring-default')
    expect(root.className).toContain('text-dimmed')
    expect(root.getAttribute('title')).toBeNull()
    expect(root.textContent).toContain('0%')
  })

  it('takes no tint when the share is null (nothing to take it of)', () => {
    const wrapper = mountCell(
      baseOptions({
        count: 5,
        countLabel: '5',
        share: null,
        title: 'Count only',
      }),
    )

    const root = wrapper.element as HTMLElement
    expect(root.style.backgroundColor).toBe('')
    expect(root.className).toContain('ring-default')
    expect(root.className).toContain('text-toned')
    expect(root.getAttribute('title')).toBe('Count only')
    expect(root.textContent).toBe('5')
  })

  it('hides the share for rank columns while still tinting by rank', () => {
    const wrapper = mountCell(
      baseOptions({ count: 5, countLabel: '5', share: 100, showShare: false }),
    )

    const root = wrapper.element as HTMLElement
    expect(root.style.backgroundColor).toBe(
      'var(--vt-heat-4, var(--heat-4))',
    )
    expect(root.textContent).toBe('5')
    expect(root.textContent).not.toContain('%')
  })

  it('drops the tint but keeps the number when heat is off', () => {
    const wrapper = mountCell(baseOptions({ heat: false }))

    const root = wrapper.element as HTMLElement
    expect(root.style.backgroundColor).toBe('')
    expect(root.className).toContain('ring-default')
    expect(root.className).toContain('text-toned')
    expect(root.textContent).toContain('10')
    expect(root.textContent).toContain('50%')
  })

  it('drops the tint but keeps the number when its tone is hidden', () => {
    const wrapper = mountCell(
      baseOptions({ share: 80, hiddenTones: new Set([4]) }),
    )

    const root = wrapper.element as HTMLElement
    expect(root.style.backgroundColor).toBe('')
    expect(root.className).toContain('ring-default')
    expect(root.textContent).toContain('10')
    expect(root.textContent).toContain('80%')
  })

  it('does not let hidden numeric tones suppress the neutral tone', () => {
    const wrapper = mountCell(
      baseOptions({
        share: 80,
        polarity: 'neutral',
        hiddenTones: new Set([4]),
      }),
    )

    expect((wrapper.element as HTMLElement).style.backgroundColor).toBe(
      'var(--vt-heat-neutral, var(--heat-neutral))',
    )
  })

  it('keeps a count without a share untinted even when heat is on', () => {
    const wrapper = mountCell(
      baseOptions({ count: 0, countLabel: '0', share: null }),
    )

    const root = wrapper.element as HTMLElement
    expect(root.style.backgroundColor).toBe('')
    expect(root.className).toContain('text-dimmed')
    expect(root.textContent).toBe('0')
  })
})

describe('useHeatColumns', () => {
  it('builds a share column with localized numbers and heat cell rendering', () => {
    let columns!: ReturnType<typeof useHeatColumns<Row>>
    const Host = defineComponent({
      name: 'ColumnsHost',
      setup() {
        columns = useHeatColumns<Row>()
        return () => h('div')
      },
    })
    const wrapper = mount(Host)

    expect(columns.formatNumber(1234)).toBe('1,234')

    const column = columns.shareColumn({
      id: 'share',
      label: 'Share',
      icon: 'i-lucide-percent',
      polarity: 'positive',
      count: () => 1234,
      share: () => 50,
      title: () => 'Half',
    })

    expect(column.id).toBe('share')
    expect(column.label).toBe('Share')
    expect(column.filter).toBe('percent')
    expect(column.sortable).toBe(true)
    expect(column.heat).toBe('share')
    expect(column.skeleton).toBe('tile')
    expect(column.filterValue?.(ROW)).toBe(50)
    expect(column.sortValue?.(ROW)).toBe(1234)

    const cell = mount(
      defineComponent({
        name: 'CellHost',
        setup() {
          return () => column.cell?.(ROW, CONTEXT)
        },
      }),
    )
    const root = cell.element as HTMLElement
    expect(root.textContent).toContain('1,234')
    expect(root.textContent).toContain('50%')
    expect(root.getAttribute('title')).toBe('Half')
    expect(root.style.backgroundColor).toBe('var(--vt-heat-2, var(--heat-2))')

    const nullShare = columns.shareColumn({
      id: 'empty',
      label: 'Empty',
      polarity: 'neutral',
      count: () => 0,
      share: () => null,
      title: () => 'None',
      sortable: false,
    })
    expect(nullShare.sortable).toBe(false)
    expect(nullShare.filterValue?.(ROW)).toBe(0)

    wrapper.unmount()
    cell.unmount()
  })

  it('builds a rank column with accessible rank titles and null handling', () => {
    let columns!: ReturnType<typeof useHeatColumns<Row>>
    const Host = defineComponent({
      name: 'ColumnsHost',
      setup() {
        columns = useHeatColumns<Row>()
        return () => h('div')
      },
    })
    const wrapper = mount(Host)

    const column = columns.rankColumn({
      id: 'count',
      label: 'Count',
      value: (row) => row.count,
    })

    expect(column.filter).toBe('number')
    expect(column.heat).toBe('rank')
    expect(column.skeleton).toBe('tile')
    expect(column.sortable).toBe(true)
    expect(column.filterValue?.(ROW)).toBe(1234)

    const rankedContext: TableCellContext = {
      ...CONTEXT,
      rank: { scale: 100, below: 2, others: 4 },
    }
    const ranked = mount(
      defineComponent({
        name: 'RankHost',
        setup() {
          return () => column.cell?.(ROW, rankedContext)
        },
      }),
    )
    const rankedRoot = ranked.element as HTMLElement
    expect(rankedRoot.textContent).toBe('1,234')
    expect(rankedRoot.style.backgroundColor).toBe('var(--vt-heat-4, var(--heat-4))')
    expect(rankedRoot.getAttribute('title')).toBe(
      'Count · 1,234 · more than 2 of 4 other rows',
    )

    const unranked = mount(
      defineComponent({
        name: 'UnrankedHost',
        setup() {
          return () => column.cell?.(ROW, CONTEXT)
        },
      }),
    )
    expect(unranked.element.getAttribute('title')).toBe('Count · 1,234')

    const nullColumn = columns.rankColumn({
      id: 'people',
      label: 'People',
      value: () => null,
    })
    const empty = mount(
      defineComponent({
        name: 'EmptyHost',
        setup() {
          return () => nullColumn.cell?.(ROW, CONTEXT)
        },
      }),
    )
    expect(empty.text()).toBe('—')

    wrapper.unmount()
    ranked.unmount()
    unranked.unmount()
    empty.unmount()
  })

  it('formats numbers in the provided Russian locale', async () => {
    let columns!: ReturnType<typeof useHeatColumns<Row>>
    const locale = ref<'en' | 'ru'>('ru')
    const Host = defineComponent({
      name: 'LocaleHost',
      setup() {
        provideTableI18n({ locale })
        const inner = defineComponent({
          name: 'InnerHost',
          setup() {
            columns = useHeatColumns<Row>()
            return () => h('div')
          },
        })
        return () => h(inner)
      },
    })
    const wrapper = mount(Host)

    expect(columns.formatNumber(1234)).toBe(
      new Intl.NumberFormat('ru').format(1234),
    )
    expect(wrapper.exists()).toBe(true)

    locale.value = 'en'
    await nextTick()
    expect(columns.formatNumber(1234)).toBe('1,234')

    wrapper.unmount()
  })
})
