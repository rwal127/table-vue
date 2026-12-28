/* eslint-disable vue/one-component-per-file */
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { provideTableI18n } from '../../src/core'
import TableHeatLegend from '../../src/nuxt-ui/components/TableHeatLegend.vue'

vi.mock('@nuxt/ui/components/Switch.vue', () => ({
  default: defineComponent({
    name: 'USwitch',
    props: {
      modelValue: { type: Boolean, default: false },
      label: { type: String, default: undefined },
      size: { type: String, default: undefined },
      ui: { type: Object, default: undefined },
    },
    emits: ['update:modelValue'],
    setup(props, { attrs, emit }) {
      return () =>
        h(
          'button',
          {
            ...attrs,
            type: 'button',
            role: 'switch',
            'aria-checked': String(props.modelValue),
            onClick: () => emit('update:modelValue', !props.modelValue),
          },
          props.label,
        )
    },
  }),
}))

describe('TableHeatLegend', () => {
  it('renders the switch, direction labels, and four tone swatches', () => {
    const wrapper = mount(TableHeatLegend, {
      props: { enabled: true, hidden: new Set<number>() },
    })

    expect(wrapper.find('[role="group"]').attributes('aria-label')).toBe(
      'Heat map',
    )
    expect(wrapper.find('[role="switch"]').text()).toBe('Heat map')
    expect(wrapper.text()).toContain('Worse')
    expect(wrapper.text()).toContain('Better')

    const swatches = wrapper.findAll('[aria-pressed]')
    expect(swatches).toHaveLength(4)

    const range = (step: number) => {
      const from = step === 1 ? 1 : (step - 1) * 25 + 1
      return `${from}–${step * 25}%`
    }
    for (let step = 1; step <= 4; step += 1) {
      const swatch = swatches[step - 1]
      if (swatch === undefined) {
        throw new Error(`Missing swatch ${step}`)
      }
      const label = `${range(step)} · where more is worse: ${range(5 - step)}`
      expect(swatch.attributes('title')).toBe(label)
      expect(swatch.attributes('aria-label')).toBe(label)
      expect(swatch.attributes('aria-pressed')).toBe('true')
      expect(swatch.attributes('disabled')).toBeUndefined()
      expect((swatch.element as HTMLElement).style.backgroundColor).toBe(
        `var(--vt-heat-${step}, var(--heat-${step}))`,
      )
    }
  })

  it('emits update:hidden when a tone swatch is toggled', async () => {
    const hidden = new Set<number>()
    const wrapper = mount(TableHeatLegend, {
      props: { enabled: true, hidden },
    })

    await wrapper.findAll('[aria-pressed]')[1]?.trigger('click')
    expect(wrapper.emitted('update:hidden')).toEqual([[new Set([2])]])
    // The original set is never mutated.
    expect(hidden.size).toBe(0)

    await wrapper.setProps({ hidden: new Set([2]) })
    const second = wrapper.findAll('[aria-pressed]')[1]
    expect(second?.attributes('aria-pressed')).toBe('false')
    expect(second?.classes()).toContain('opacity-30')

    await second?.trigger('click')
    expect(wrapper.emitted('update:hidden')?.[1]).toEqual([new Set()])
  })

  it('emits update:enabled from the global switch and disables swatches when off', async () => {
    const wrapper = mount(TableHeatLegend, {
      props: { enabled: true, hidden: new Set<number>() },
    })

    await wrapper.find('[role="switch"]').trigger('click')
    expect(wrapper.emitted('update:enabled')).toEqual([[false]])

    await wrapper.setProps({ enabled: false })
    const swatches = wrapper.findAll('[aria-pressed]')
    for (const swatch of swatches) {
      expect(swatch.attributes('disabled')).toBeDefined()
      expect(swatch.classes()).toContain('opacity-20')
    }
    await swatches[0]?.trigger('click')
    expect(wrapper.emitted('update:hidden')).toBeUndefined()
  })

  it('updates the switch accessible name when the locale changes', async () => {
    const locale = ref<'en' | 'ru'>('en')
    const Provider = defineComponent({
      name: 'LocaleSwitchProvider',
      setup() {
        provideTableI18n({ locale })
        return () =>
          h(TableHeatLegend, { enabled: true, hidden: new Set<number>() })
      },
    })
    const wrapper = mount(Provider)

    expect(wrapper.find('[role="switch"]').attributes('aria-label')).toBe(
      'Heat map',
    )

    locale.value = 'ru'
    await nextTick()

    expect(wrapper.find('[role="switch"]').attributes('aria-label')).toBe(
      'Тепловая карта',
    )
  })

  it('localizes labels through table i18n', () => {
    const Provider = defineComponent({
      name: 'LegendProvider',
      setup() {
        provideTableI18n({ locale: 'ru' })
        return () =>
          h(TableHeatLegend, { enabled: true, hidden: new Set<number>() })
      },
    })
    const wrapper = mount(Provider)

    expect(wrapper.find('[role="group"]').attributes('aria-label')).toBe(
      'Тепловая карта',
    )
    expect(wrapper.text()).toContain('Хуже')
    expect(wrapper.text()).toContain('Лучше')
    expect(wrapper.findAll('[aria-pressed]')[0]?.attributes('title')).toBe(
      '1–25% · где больше — хуже: 76–100%',
    )
  })
})
