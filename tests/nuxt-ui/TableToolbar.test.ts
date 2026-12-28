/* eslint-disable vue/one-component-per-file */
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import type { ColumnFilter } from '../../src/core'
import TableToolbar from '../../src/nuxt-ui/components/TableToolbar.vue'
import type { TableToolbarProps } from '../../src/nuxt-ui/components/TableToolbar.vue'

interface MenuItemStub {
  label?: string
  icon?: string
  type?: string
  checked?: boolean
  disabled?: boolean
  onSelect?: (event: Event) => void
  onUpdateChecked?: (checked: boolean) => void
}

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
      square: { type: Boolean, default: false },
    },
    setup(props, { attrs, slots }) {
      return () =>
        h(
          'button',
          {
            type: 'button',
            ...attrs,
            'data-variant': props.variant,
            'data-icon': props.icon,
          },
          slots.default?.() ?? props.label,
        )
    },
  }),
}))

vi.mock('@nuxt/ui/components/DropdownMenu.vue', () => ({
  default: defineComponent({
    name: 'UDropdownMenu',
    props: {
      items: { type: Array, default: () => [] },
      content: { type: Object, default: undefined },
    },
    setup(props, { slots }) {
      return () =>
        h('div', { class: 'menu' }, [
          slots.default?.(),
          ...((props.items as MenuItemStub[][]).flat() ?? [])
            .filter((item): item is MenuItemStub => Boolean(item))
            .map((item) => {
              if (item.type === 'checkbox') {
                return h('label', { class: 'menu-checkbox' }, [
                  h('input', {
                    type: 'checkbox',
                    checked: Boolean(item.checked),
                    disabled: Boolean(item.disabled),
                    onChange: (event: Event) => {
                      item.onUpdateChecked?.(
                        (event.target as HTMLInputElement).checked,
                      )
                    },
                  }),
                  item.label ?? '',
                ])
              }

              return h(
                'button',
                {
                  type: 'button',
                  class: 'menu-item',
                  disabled: Boolean(item.disabled),
                  onClick: (event: MouseEvent) => item.onSelect?.(event),
                },
                item.label ?? '',
              )
            }),
        ])
    },
  }),
}))

vi.mock('@nuxt/ui/components/Tooltip.vue', () => ({
  default: defineComponent({
    name: 'UTooltip',
    props: {
      text: { type: String, default: undefined },
      content: { type: Object, default: undefined },
    },
    setup(props, { slots }) {
      return () =>
        h(
          'span',
          { class: 'tooltip', 'data-tooltip-text': props.text },
          slots.default?.(),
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

const COLUMNS = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
]

type ToolbarMountProps = Partial<
  TableToolbarProps & {
    fullscreen: boolean
    filters: ColumnFilter[]
    openFilterId: string | null
    heatEnabled: boolean
    hiddenTones: ReadonlySet<number>
  }
>

function mountToolbar(overrides: ToolbarMountProps = {}, extra = {}) {
  return mount(TableToolbar, {
    props: {
      columns: COLUMNS,
      hiddenIds: [],
      hasTotal: false,
      hideTotal: false,
      isLayoutModified: false,
      hasHeat: false,
      filters: [] as ColumnFilter[],
      openFilterId: null,
      heatEnabled: false,
      hiddenTones: new Set<number>(),
      ...overrides,
    },
    ...extra,
  })
}

function buttonWithText(
  wrapper: VueWrapper,
  text: string,
): DOMWrapper<Element> {
  const button = wrapper
    .findAll('button')
    .find((candidate) => candidate.text().trim() === text)

  if (button === undefined) {
    throw new Error(`Button "${text}" not found`)
  }

  return button
}

function checkboxWithLabel(
  wrapper: VueWrapper,
  label: string,
): DOMWrapper<Element> | undefined {
  const labelNode = wrapper
    .findAll('label')
    .find((candidate) => candidate.text().trim() === label)

  return labelNode?.find('input[type="checkbox"]')
}

function menuItems(wrapper: VueWrapper): MenuItemStub[] {
  const items = wrapper
    .findComponent({ name: 'UDropdownMenu' })
    .props('items') as MenuItemStub[][]

  return items.flat().filter((item): item is MenuItemStub => Boolean(item))
}

function menuItem(wrapper: VueWrapper, label: string): MenuItemStub {
  const item = menuItems(wrapper).find((candidate) => candidate.label === label)

  if (item === undefined) {
    throw new Error(`Menu item "${label}" not found`)
  }

  return item
}

describe('TableToolbar', () => {
  it('renders the columns menu, fullscreen toggle, and custom slots', () => {
    const wrapper = mountToolbar(
      {},
      {
        slots: {
          toolbar: '<span data-test="toolbar-slot">Bulk actions</span>',
          'toolbar-end': '<span data-test="end-slot">End</span>',
          panel: '<div data-test="panel-slot">Panel</div>',
        },
      },
    )

    expect(buttonWithText(wrapper, 'Columns').exists()).toBe(true)
    expect(wrapper.find('[data-test="toolbar-slot"]').text()).toBe(
      'Bulk actions',
    )
    expect(wrapper.find('[data-test="end-slot"]').text()).toBe('End')
    expect(wrapper.find('[data-test="panel-slot"]').text()).toBe('Panel')

    const fullscreen = wrapper.find('button[aria-label="Full screen"]')
    expect(fullscreen.exists()).toBe(true)
    expect(fullscreen.attributes('aria-pressed')).toBe('false')
    expect(fullscreen.attributes('data-icon')).toBe('i-lucide-maximize-2')
    expect(wrapper.find('[data-tooltip-text]').attributes('data-tooltip-text')).toBe(
      'Full screen',
    )

    expect(checkboxWithLabel(wrapper, 'Alpha')?.attributes('checked')).toBeDefined()
    expect((checkboxWithLabel(wrapper, 'Alpha')?.element as HTMLInputElement).checked).toBe(
      true,
    )
    expect((checkboxWithLabel(wrapper, 'Beta')?.element as HTMLInputElement).checked).toBe(
      true,
    )
    expect(checkboxWithLabel(wrapper, 'Total row')).toBeUndefined()
    expect(buttonWithText(wrapper, 'Show all').attributes('disabled')).toBeDefined()
    expect(
      buttonWithText(wrapper, 'Reset layout').attributes('disabled'),
    ).toBeDefined()
    expect(wrapper.find('[role="switch"]').exists()).toBe(false)
  })

  it('emits toggleColumn for column checkboxes and keeps the menu open', async () => {
    const wrapper = mountToolbar({ hiddenIds: ['b'] })

    expect((checkboxWithLabel(wrapper, 'Alpha')?.element as HTMLInputElement).checked).toBe(
      true,
    )
    expect((checkboxWithLabel(wrapper, 'Beta')?.element as HTMLInputElement).checked).toBe(
      false,
    )

    await checkboxWithLabel(wrapper, 'Alpha')?.setValue(false)
    await checkboxWithLabel(wrapper, 'Beta')?.setValue(true)
    expect(wrapper.emitted('toggleColumn')).toEqual([
      ['a', false],
      ['b', true],
    ])

    for (const label of ['Alpha', 'Beta']) {
      const preventDefault = vi.fn()
      menuItem(wrapper, label).onSelect?.({
        preventDefault,
      } as unknown as Event)
      expect(preventDefault).toHaveBeenCalled()
    }
  })

  it('shows the Total row toggle only when a total exists', async () => {
    const shown = mountToolbar({ hasTotal: true, hideTotal: false })
    const totalBox = checkboxWithLabel(shown, 'Total row')
    expect(totalBox).toBeDefined()
    expect((totalBox?.element as HTMLInputElement).checked).toBe(true)
    await totalBox?.setValue(false)
    expect(shown.emitted('toggleTotal')).toEqual([[false]])

    const hidden = mountToolbar({ hasTotal: true, hideTotal: true })
    const hiddenBox = checkboxWithLabel(hidden, 'Total row')
    expect((hiddenBox?.element as HTMLInputElement).checked).toBe(false)
    await hiddenBox?.setValue(true)
    expect(hidden.emitted('toggleTotal')).toEqual([[true]])

    const absent = mountToolbar({ hasTotal: false })
    expect(checkboxWithLabel(absent, 'Total row')).toBeUndefined()
  })

  it('enables Show all and Reset layout from state and emits their events', async () => {
    const wrapper = mountToolbar({
      hiddenIds: ['a'],
      isLayoutModified: true,
    })

    const showAll = buttonWithText(wrapper, 'Show all')
    const reset = buttonWithText(wrapper, 'Reset layout')
    expect(showAll.attributes('disabled')).toBeUndefined()
    expect(reset.attributes('disabled')).toBeUndefined()

    await showAll.trigger('click')
    await reset.trigger('click')
    expect(wrapper.emitted('showAll')).toHaveLength(1)
    expect(wrapper.emitted('resetLayout')).toHaveLength(1)
  })

  it('toggles fullscreen and reflects the active state', async () => {
    const inactive = mountToolbar({ fullscreen: false })
    await inactive
      .find('button[aria-label="Full screen"]')
      .trigger('click')
    expect(inactive.emitted('update:fullscreen')).toEqual([[true]])

    const active = mountToolbar({ fullscreen: true })
    const button = active.find('button[aria-label="Exit full screen"]')
    expect(button.exists()).toBe(true)
    expect(button.attributes('aria-pressed')).toBe('true')
    expect(button.attributes('data-icon')).toBe('i-lucide-minimize-2')
    expect(button.attributes('data-variant')).toBe('soft')
    expect(active.find('[data-tooltip-text]').attributes('data-tooltip-text')).toBe(
      'Exit full screen',
    )
    await button.trigger('click')
    expect(active.emitted('update:fullscreen')).toEqual([[false]])
  })

  it('renders filter chips with derived or supplied labels and clears them', async () => {
    const filters: ColumnFilter[] = [
      { id: 'a', kind: 'text', text: 'foo', min: '', max: '' },
      { id: 'b', kind: 'number', text: '', min: '5', max: '' },
    ]
    const wrapper = mountToolbar({ filters, openFilterId: 'a' })

    const chipTexts = wrapper.findAll('.popover-trigger button').map((button) => button.text())
    expect(chipTexts).toEqual(['Alpha: «foo»', 'Beta: ≥ 5'])
    expect(wrapper.find('.popover-content').exists()).toBe(true)

    const clear = buttonWithText(wrapper, 'Clear filters')
    await clear.trigger('click')
    expect(wrapper.emitted('update:filters')?.at(-1)).toEqual([[]])
    expect(wrapper.emitted('update:openFilterId')?.at(-1)).toEqual([null])

    const custom = mountToolbar({
      filters: [filters[0] as ColumnFilter],
      labels: { a: 'Custom Alpha' },
    })
    expect(
      custom.findAll('.popover-trigger button').map((button) => button.text()),
    ).toEqual(['Custom Alpha: «foo»'])
  })

  it('shows the heat legend only when hasHeat and forwards its model updates', async () => {
    const wrapper = mountToolbar({
      hasHeat: true,
      heatEnabled: true,
      hiddenTones: new Set<number>(),
    })

    const legend = wrapper.find('[role="group"]')
    expect(legend.exists()).toBe(true)
    expect(legend.attributes('aria-label')).toBe('Heat map')
    expect(legend.findAll('[aria-pressed]')).toHaveLength(4)

    await legend.findAll('[aria-pressed]')[1]?.trigger('click')
    expect(wrapper.emitted('update:hiddenTones')?.at(-1)).toEqual([
      new Set([2]),
    ])

    await wrapper.find('[role="switch"]').trigger('click')
    expect(wrapper.emitted('update:heatEnabled')).toEqual([[false]])
  })
})
