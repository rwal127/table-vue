/* eslint-disable vue/one-component-per-file */
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import type { ColumnFilter } from '../../src/core'
import { provideTableI18n } from '../../src/core'
import TableColumnFilters from '../../src/nuxt-ui/components/TableColumnFilters.vue'

vi.mock('@nuxt/ui/components/Button.vue', () => ({
  default: defineComponent({
    name: 'UButton',
    props: {
      label: { type: String, default: undefined },
      icon: { type: String, default: undefined },
      trailingIcon: { type: String, default: undefined },
      color: { type: String, default: undefined },
      variant: { type: String, default: undefined },
      size: { type: String, default: undefined },
    },
    setup(props, { attrs, slots }) {
      return () =>
        h(
          'button',
          {
            type: 'button',
            ...attrs,
            'data-variant': props.variant,
          },
          slots.default?.() ?? props.label,
        )
    },
  }),
}))

vi.mock('@nuxt/ui/components/Input.vue', () => ({
  default: defineComponent({
    name: 'UInput',
    props: {
      modelValue: { type: [String, Number], default: '' },
      placeholder: { type: String, default: undefined },
      type: { type: String, default: 'text' },
      autofocus: { type: Boolean, default: false },
      size: { type: String, default: undefined },
    },
    emits: ['update:modelValue'],
    setup(props, { attrs, emit }) {
      return () =>
        h('input', {
          ...attrs,
          type: props.type,
          value: props.modelValue,
          placeholder: props.placeholder,
          onInput: (event: Event) =>
            emit(
              'update:modelValue',
              (event.target as HTMLInputElement).value,
            ),
        })
    },
  }),
}))

vi.mock('@nuxt/ui/components/Popover.vue', () => ({
  default: defineComponent({
    name: 'UPopover',
    props: {
      open: { type: Boolean, default: false },
      content: { type: Object, default: undefined },
    },
    emits: ['update:open'],
    setup(props, { slots }) {
      return () =>
        h('div', { class: 'popover' }, [
          h('div', { class: 'popover-trigger' }, slots.default?.()),
          props.open
            ? h('div', { class: 'popover-content' }, slots.content?.())
            : null,
        ])
    },
  }),
}))

const LABELS = {
  name: 'Name',
  note: 'Note',
  score: 'Score',
  amount: 'Amount',
  ratio: 'Ratio',
  rate: 'Rate',
}

function filter(overrides: Partial<ColumnFilter> & { id: string }): ColumnFilter {
  return { kind: 'text', text: '', min: '', max: '', ...overrides }
}

function mountStateful(filters: ColumnFilter[], openId: string | null = null) {
  const filtersRef = ref(filters)
  const openIdRef = ref<string | null>(openId)

  const Host = defineComponent({
    name: 'FiltersHost',
    setup() {
      return () =>
        h(TableColumnFilters, {
          labels: LABELS,
          filters: filtersRef.value,
          openId: openIdRef.value,
          'onUpdate:filters': (next: ColumnFilter[]) => {
            filtersRef.value = next
          },
          'onUpdate:openId': (next: string | null) => {
            openIdRef.value = next
          },
        })
    },
  })

  const wrapper = mount(Host)
  const child = wrapper.findComponent(TableColumnFilters)

  return { wrapper, child, filtersRef, openIdRef }
}

describe('TableColumnFilters', () => {
  it('formats active and inactive filter summaries', () => {
    const wrapper = mount(TableColumnFilters, {
      props: {
        labels: LABELS,
        openId: null,
        filters: [
          filter({ id: 'name' }),
          filter({ id: 'note', text: '  foo ' }),
          filter({ id: 'score', kind: 'number', min: '10' }),
          filter({ id: 'amount', kind: 'number', max: '20' }),
          filter({ id: 'ratio', kind: 'percent', min: '5', max: '15' }),
          filter({ id: 'rate', kind: 'percent', min: '5' }),
          filter({ id: 'ratioMax', kind: 'percent', max: '15' }),
          filter({ id: 'unknown', text: 'bar' }),
        ],
      },
    })

    const buttons = wrapper.findAll('button')
    const labels = buttons
      .map((button) => button.text())
      .filter((text) => text !== 'Clear filters')
    expect(labels).toEqual([
      'Name: any',
      'Note: «foo»',
      'Score: ≥ 10',
      'Amount: ≤ 20',
      'Ratio: 5–15%',
      'Rate: ≥ 5%',
      'ratioMax: ≤ 15%',
      'unknown: «bar»',
    ])
    expect(
      buttons.some((button) => button.text() === 'Clear filters'),
    ).toBe(true)
    expect(
      buttons.find((button) => button.text() === 'Name: any')?.attributes('data-variant'),
    ).toBe('outline')
    expect(
      buttons.find((button) => button.text() === 'Note: «foo»')?.attributes('data-variant'),
    ).toBe('soft')
  })

  it('updates text filters from the popover input', async () => {
    const { wrapper, child } = mountStateful([
      filter({ id: 'name', text: 'al' }),
    ], 'name')

    expect(wrapper.find('.popover-content').exists()).toBe(true)
    expect(wrapper.find('.popover-content p').text()).toBe('Name')

    const input = wrapper.find('.popover-content input')
    expect(input.attributes('placeholder')).toBe('Contains')
    expect((input.element as HTMLInputElement).value).toBe('al')

    await input.setValue('beta')
    expect(child.emitted('update:filters')?.at(-1)).toEqual([
      [filter({ id: 'name', text: 'beta' })],
    ])
    expect(wrapper.find('button').text()).toBe('Name: «beta»')
  })

  it('updates both bounds of number and percent ranges', async () => {
    const { wrapper, child } = mountStateful([
      filter({ id: 'score', kind: 'number' }),
    ], 'score')

    let inputs = wrapper.findAll('.popover-content input')
    expect(inputs).toHaveLength(2)
    expect(inputs[0]?.attributes('placeholder')).toBe('from')
    expect(inputs[1]?.attributes('placeholder')).toBe('to')

    await inputs[0]?.setValue('5')
    inputs = wrapper.findAll('.popover-content input')
    await inputs[1]?.setValue('12')
    expect(child.emitted('update:filters')?.at(-1)).toEqual([
      [filter({ id: 'score', kind: 'number', min: '5', max: '12' })],
    ])
    expect(wrapper.find('button').text()).toBe('Score: 5–12')

    const percentHost = mountStateful([
      filter({ id: 'ratio', kind: 'percent' }),
    ], 'ratio')
    inputs = percentHost.wrapper.findAll('.popover-content input')
    expect(percentHost.wrapper.find('.popover-content').text()).toContain('%')
    await inputs[0]?.setValue('10')
    expect(percentHost.child.emitted('update:filters')?.at(-1)).toEqual([
      [filter({ id: 'ratio', kind: 'percent', min: '10' })],
    ])
    expect(percentHost.wrapper.find('button').text()).toBe('Ratio: ≥ 10%')
  })

  it('uses locale-safe decimal text inputs for number and percent ranges', async () => {
    const numberHost = mountStateful(
      [filter({ id: 'score', kind: 'number' })],
      'score',
    )
    let inputs = numberHost.wrapper.findAll('.popover-content input')
    expect(inputs).toHaveLength(2)
    for (const input of inputs) {
      expect(input.attributes('type')).toBe('text')
      expect(input.attributes('inputmode')).toBe('decimal')
      expect(input.attributes('autocomplete')).toBe('off')
    }

    await inputs[0]?.setValue('45,5')
    expect(numberHost.child.emitted('update:filters')?.at(-1)).toEqual([
      [filter({ id: 'score', kind: 'number', min: '45,5' })],
    ])
    expect(numberHost.wrapper.find('button').text()).toBe('Score: ≥ 45,5')

    const percentHost = mountStateful(
      [filter({ id: 'ratio', kind: 'percent' })],
      'ratio',
    )
    inputs = percentHost.wrapper.findAll('.popover-content input')
    expect(inputs).toHaveLength(2)
    for (const input of inputs) {
      expect(input.attributes('type')).toBe('text')
      expect(input.attributes('inputmode')).toBe('decimal')
      expect(input.attributes('autocomplete')).toBe('off')
    }

    await inputs[1]?.setValue('45,5')
    expect(percentHost.child.emitted('update:filters')?.at(-1)).toEqual([
      [filter({ id: 'ratio', kind: 'percent', max: '45,5' })],
    ])
    expect(percentHost.wrapper.find('button').text()).toBe('Ratio: ≤ 45,5%')
  })

  it('removes a filter from its popover and closes the open chip', async () => {
    const score = filter({ id: 'score', kind: 'number', min: '3' })
    const { wrapper, child, filtersRef, openIdRef } = mountStateful(
      [filter({ id: 'name', text: 'foo' }), score],
      'name',
    )

    const remove = wrapper
      .findAll('.popover-content button')
      .find((button) => button.text() === 'Remove filter')
    await remove?.trigger('click')

    expect(child.emitted('update:filters')?.at(-1)).toEqual([[score]])
    expect(child.emitted('update:openId')?.at(-1)).toEqual([null])
    expect(filtersRef.value).toEqual([score])
    expect(openIdRef.value).toBeNull()
    expect(wrapper.find('.popover-content').exists()).toBe(false)
  })

  it('shows Clear filters only for multiple filters and clears them all', async () => {
    const single = mount(TableColumnFilters, {
      props: {
        labels: LABELS,
        filters: [filter({ id: 'name', text: 'foo' })],
        openId: 'name',
      },
    })
    expect(
      single.findAll('button').some((button) => button.text() === 'Clear filters'),
    ).toBe(false)

    const { wrapper, child } = mountStateful(
      [filter({ id: 'name', text: 'foo' }), filter({ id: 'note', text: 'bar' })],
      'name',
    )

    const clear = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Clear filters')
    expect(clear).toBeDefined()
    await clear?.trigger('click')

    expect(child.emitted('update:filters')?.at(-1)).toEqual([[]])
    expect(child.emitted('update:openId')?.at(-1)).toEqual([null])
    expect(wrapper.findAll('button')).toHaveLength(0)
  })

  it('opens and closes the popover through update:open', async () => {
    const { wrapper, child, openIdRef } = mountStateful([
      filter({ id: 'name' }),
    ])

    expect(wrapper.find('.popover-content').exists()).toBe(false)
    wrapper.findComponent({ name: 'UPopover' }).vm.$emit('update:open', true)
    await nextTick()
    expect(openIdRef.value).toBe('name')
    expect(wrapper.find('.popover-content').exists()).toBe(true)

    wrapper.findComponent({ name: 'UPopover' }).vm.$emit('update:open', false)
    await nextTick()
    expect(openIdRef.value).toBeNull()
    expect(child.emitted('update:openId')).toEqual([['name'], [null]])
  })

  it('localizes popover labels through table i18n', () => {
    const Provider = defineComponent({
      name: 'FiltersProvider',
      setup() {
        provideTableI18n({ locale: 'ru' })
        return () =>
          h(TableColumnFilters, {
            labels: { name: 'Имя' },
            filters: [filter({ id: 'name', text: 'foo' }), filter({ id: 'name2' })],
            openId: 'name',
          })
      },
    })
    const wrapper = mount(Provider)

    expect(wrapper.find('.popover-content input').attributes('placeholder')).toBe(
      'Содержит',
    )
    const texts = wrapper.findAll('button').map((button) => button.text())
    expect(texts).toContain('Имя: «foo»')
    expect(texts).toContain('Убрать фильтр')
    expect(texts).toContain('Сбросить фильтры')
  })
})
