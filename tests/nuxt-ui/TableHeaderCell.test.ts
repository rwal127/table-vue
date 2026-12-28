/* eslint-disable vue/one-component-per-file */
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { enMessages } from '../../src/core'
import TableHeaderCell from '../../src/nuxt-ui/components/TableHeaderCell.vue'
import type {
  TableHeaderCellProps,
  TableHeaderColumn,
} from '../../src/nuxt-ui/components/TableHeaderCell.vue'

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
      color: { type: String, default: undefined },
      variant: { type: String, default: undefined },
      size: { type: String, default: undefined },
    },
    setup(props, { attrs, slots }) {
      return () =>
        h(
          'button',
          { type: 'button', ...attrs },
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

vi.mock('@nuxt/ui/components/Icon.vue', () => ({
  default: defineComponent({
    name: 'UIcon',
    inheritAttrs: false,
    props: { name: { type: String, default: '' } },
    setup(props, { attrs }) {
      return () => h('span', { ...attrs, 'data-icon': props.name })
    },
  }),
}))

vi.mock('@nuxt/ui/components/Skeleton.vue', () => ({
  default: defineComponent({
    name: 'USkeleton',
    inheritAttrs: false,
    setup(_, { attrs }) {
      return () => h('div', { ...attrs, class: ['skeleton', attrs.class] })
    },
  }),
}))

vi.mock('@nuxt/ui/components/Tooltip.vue', () => ({
  default: defineComponent({
    name: 'UTooltip',
    props: {
      text: { type: String, default: undefined },
      delayDuration: { type: Number, default: 0 },
      content: { type: Object, default: undefined },
      ui: { type: Object, default: undefined },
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

const COLUMN: TableHeaderColumn = {
  id: 'metric',
  label: 'Metric',
  icon: 'i-lucide-sigma',
  sortable: true,
}

function mountHeader(
  overrides: Partial<TableHeaderCellProps> = {},
  columnOverrides: Partial<TableHeaderColumn> = {},
) {
  return mount(TableHeaderCell, {
    props: {
      column: { ...COLUMN, ...columnOverrides },
      sorted: false,
      filtered: false,
      pinned: false,
      fixed: false,
      resizing: false,
      dragActive: false,
      heatChecked: false,
      heatDisabled: false,
      filterable: true,
      ...overrides,
    },
  })
}

function menuGroups(wrapper: VueWrapper): MenuItemStub[][] {
  return wrapper
    .findComponent({ name: 'UDropdownMenu' })
    .props('items') as MenuItemStub[][]
}

function menuItemLabels(wrapper: VueWrapper): string[] {
  return menuGroups(wrapper)
    .flat()
    .map((item) => item.label)
    .filter((label): label is string => typeof label === 'string')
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

describe('TableHeaderCell', () => {
  it('renders a skeleton placeholder header without controls', () => {
    const wrapper = mountHeader({}, { placeholder: true })

    expect(wrapper.find('.skeleton').exists()).toBe(true)
    expect(wrapper.find('[data-resize-handle]').exists()).toBe(false)
    expect(wrapper.find('[title="Drag to move the column"]').exists()).toBe(false)
    expect(wrapper.findAll('button')).toHaveLength(0)
  })

  it('renders the icon with optional custom color and accessible title', () => {
    const colored = mountHeader({}, { color: 'tomato', iconTitle: 'Sum' })
    const icon = colored.find('[data-icon="i-lucide-sigma"]')

    expect(icon.exists()).toBe(true)
    expect((icon.element as HTMLElement).style.color).toBe('tomato')
    expect(icon.attributes('title')).toBe('Sum')
    expect(icon.attributes('aria-label')).toBe('Sum')
    expect(icon.attributes('aria-hidden')).toBeUndefined()
    expect(colored.text()).toContain('Metric')

    const muted = mountHeader({}, { color: null })
    const mutedIcon = muted.find('[data-icon="i-lucide-sigma"]')
    expect(mutedIcon.classes()).toContain('text-muted')
    expect(mutedIcon.attributes('aria-hidden')).toBe('true')
  })

  it('emits sort on the label button and reflects sorted/filtered icons', async () => {
    const wrapper = mountHeader()
    const sortButton = buttonWithText(wrapper, 'Metric')

    await sortButton.trigger('click')
    await sortButton.trigger('click', { shiftKey: true })

    expect(wrapper.emitted('sort')).toEqual([[false], [true]])
    expect(wrapper.find('[data-icon="i-heroicons-funnel"]').exists()).toBe(
      false,
    )
    expect(wrapper.find('[data-icon="i-heroicons-arrow-up"]').exists()).toBe(
      false,
    )

    const ascending = mountHeader({ sorted: 'asc', filtered: true })
    expect(
      ascending.find('[data-icon="i-heroicons-arrow-up"]').exists(),
    ).toBe(true)
    expect(
      ascending.find('[data-icon="i-heroicons-funnel"]').exists(),
    ).toBe(true)

    const descending = mountHeader({ sorted: 'desc' })
    expect(
      descending.find('[data-icon="i-heroicons-arrow-down"]').exists(),
    ).toBe(true)
  })

  it('renders a non-interactive label for unsortable columns', async () => {
    const wrapper = mountHeader({}, { sortable: false })
    const label = wrapper
      .findAll('span')
      .find((span) => span.text().trim() === 'Metric')

    expect(label).toBeDefined()
    await label?.trigger('click')
    expect(wrapper.emitted('sort')).toBeUndefined()
    expect(
      wrapper.findAll('button').some((button) => button.text() === 'Metric'),
    ).toBe(false)
  })

  it('appends rank help to the info tooltip and supports plain descriptions', () => {
    const plain = mountHeader({}, { description: 'Total volume' })
    const tooltip = plain.findComponent({ name: 'UTooltip' })
    expect(tooltip.props('text')).toBe('Total volume')
    const info = plain.find('[role="img"]')
    expect(info.attributes('aria-label')).toBe('Total volume')
    expect(info.attributes('tabindex')).toBe('0')
    expect(info.find('[data-icon="i-lucide-info"]').exists()).toBe(true)

    const ranked = mountHeader(
      {},
      { description: 'Total volume', heat: 'rank' },
    )
    const expected = `Total volume ${enMessages.rankHelp}`
    expect(
      ranked.findComponent({ name: 'UTooltip' }).props('text'),
    ).toBe(expected)
    expect(ranked.find('[role="img"]').attributes('aria-label')).toBe(expected)

    const none = mountHeader()
    expect(none.find('[role="img"]').exists()).toBe(false)
    expect(none.findComponent({ name: 'UTooltip' }).exists()).toBe(false)
  })

  it('renders the drag handle and emits drag events for movable columns', async () => {
    const wrapper = mountHeader()
    const handle = wrapper.find('[title="Drag to move the column"]')

    expect(handle.exists()).toBe(true)
    expect(
      handle.find('[data-icon="i-lucide-grip-vertical"]').exists(),
    ).toBe(true)

    const header = wrapper.find('div')
    expect(header.attributes('draggable')).toBe('true')

    await header.trigger('dragstart')
    await header.trigger('dragend')

    expect(wrapper.emitted('dragStart')).toHaveLength(1)
    expect(wrapper.emitted('dragEnd')).toHaveLength(1)
  })

  it('blocks moving pinned columns and shows locked stripes during drag', () => {
    const dragging = mountHeader({ pinned: 'left', dragActive: true })
    const header = dragging.find('div')

    expect(dragging.find('[title="Drag to move the column"]').exists()).toBe(
      false,
    )
    expect(header.attributes('draggable')).toBeUndefined()

    const dragstart = new Event('dragstart', { cancelable: true })
    header.element.dispatchEvent(dragstart)
    expect(dragstart.defaultPrevented).toBe(true)
    expect(dragging.emitted('dragStart')).toBeUndefined()

    const stripes = dragging.find('.locked-stripes')
    expect(stripes.exists()).toBe(true)
    expect(stripes.text()).toContain('Fixed')

    const idle = mountHeader({ pinned: 'left', dragActive: false })
    expect(idle.find('.locked-stripes').exists()).toBe(false)
  })

  it('fits the header content when the column width is fixed', () => {
    const text = mountHeader({ fixed: true })
    expect(text.find('div').classes()).toContain('@container/header')
    expect(text.find('div').classes()).toContain('[contain:inline-size]')
    const label = text
      .findAll('span')
      .find((span) => span.text().trim() === 'Metric')
    expect(label?.classes()).toContain('truncate')
    expect(label?.attributes('title')).toBe('Metric')
    expect(
      text.find('[title="Drag to move the column"]').classes(),
    ).toContain('@max-[7rem]/header:hidden')
    expect(
      text.find('[data-icon="i-lucide-sigma"]').classes(),
    ).toContain('@max-[7rem]/header:hidden')

    const heat = mountHeader({ fixed: true }, { heat: 'share' })
    expect(
      heat
        .findAll('span')
        .find((span) => span.text().trim() === 'Metric')
        ?.classes(),
    ).toContain('line-clamp-2')

    const unfixed = mountHeader({ fixed: false })
    const unfixedLabel = unfixed
      .findAll('span')
      .find((span) => span.text().trim() === 'Metric')
    expect(unfixedLabel?.attributes('title')).toBeUndefined()
    expect(
      unfixed.find('[title="Drag to move the column"]').classes(),
    ).not.toContain('@max-[7rem]/header:hidden')
    expect(
      unfixed.find('[data-icon="i-lucide-sigma"]').classes(),
    ).not.toContain('@max-[7rem]/header:hidden')
  })

  it('runs column menu actions for sort, filter, pin, fit, heat, and hide', async () => {
    const wrapper = mountHeader({ fixed: true }, { heat: 'share' })

    await buttonWithText(wrapper, 'Sort ascending').trigger('click')
    await buttonWithText(wrapper, 'Sort descending').trigger('click')
    await buttonWithText(wrapper, 'Filter').trigger('click')

    expect(wrapper.emitted('sort')).toEqual([
      [false, false],
      [false, true],
    ])
    expect(wrapper.emitted('filter')).toHaveLength(1)

    await buttonWithText(wrapper, 'Pin to start').trigger('click')
    await buttonWithText(wrapper, 'Pin to end').trigger('click')
    expect(wrapper.emitted('pin')).toEqual([['left'], ['right']])

    await buttonWithText(wrapper, 'Fit width to content').trigger('click')
    expect(wrapper.emitted('fitWidth')).toHaveLength(1)

    await buttonWithText(wrapper, 'Hide').trigger('click')
    expect(wrapper.emitted('hide')).toHaveLength(1)

    const heat = checkboxWithLabel(wrapper, 'Heat map')
    expect(heat).toBeDefined()
    expect((heat?.element as HTMLInputElement).checked).toBe(false)
    await heat?.setValue(true)
    expect(wrapper.emitted('toggleHeat')).toEqual([[true]])
  })

  it('omits fit width when unfixed and heat controls for non-heat columns', () => {
    const wrapper = mountHeader({ fixed: false })

    expect(
      wrapper
        .findAll('button')
        .some((button) => button.text() === 'Fit width to content'),
    ).toBe(false)
    expect(checkboxWithLabel(wrapper, 'Heat map')).toBeUndefined()
  })

  it('hides the Filter menu item when filterable is false', () => {
    const sortable = mountHeader({ filterable: false })
    expect(menuItemLabels(sortable)).toEqual([
      'Sort ascending',
      'Sort descending',
      'Pin to start',
      'Pin to end',
      'Hide',
    ])
    expect(menuItemLabels(sortable)).not.toContain('Filter')

    const unsortable = mountHeader({ filterable: false }, { sortable: false })
    expect(menuItemLabels(unsortable)).not.toContain('Filter')
    expect(menuGroups(unsortable)).toHaveLength(2)
    expect(menuGroups(unsortable)[0]?.map((item) => item.label)).toEqual([
      'Pin to start',
      'Pin to end',
    ])
  })

  it('reflects heat checkbox state and disabled flag', async () => {
    const checked = mountHeader(
      { heatChecked: true, heatDisabled: false },
      { heat: 'rank' },
    )
    const heat = checkboxWithLabel(checked, 'Heat map')
    expect((heat?.element as HTMLInputElement).checked).toBe(true)
    expect((heat?.element as HTMLInputElement).disabled).toBe(false)
    await heat?.setValue(false)
    expect(checked.emitted('toggleHeat')).toEqual([[false]])

    const disabled = mountHeader(
      { heatChecked: true, heatDisabled: true },
      { heat: 'rank' },
    )
    const disabledHeat = checkboxWithLabel(disabled, 'Heat map')
    expect((disabledHeat?.element as HTMLInputElement).checked).toBe(true)
    expect((disabledHeat?.element as HTMLInputElement).disabled).toBe(true)
  })

  it('emits unpin for pinned columns and offers the opposite pin side', async () => {
    const left = mountHeader({ pinned: 'left' })
    await buttonWithText(left, 'Unpin').trigger('click')
    expect(left.emitted('pin')).toEqual([[false]])
    expect(
      left.findAll('button').some((button) => button.text() === 'Pin to end'),
    ).toBe(true)

    const right = mountHeader({ pinned: 'right' })
    await buttonWithText(right, 'Unpin').trigger('click')
    expect(right.emitted('pin')).toEqual([[false]])
    expect(
      right.findAll('button').some((button) => button.text() === 'Pin to start'),
    ).toBe(true)
  })

  it('forwards the dropdown close-autofocus event', () => {
    const wrapper = mountHeader()
    const content = wrapper
      .findComponent({ name: 'UDropdownMenu' })
      .props('content') as { onCloseAutoFocus?: (event: Event) => void }
    const event = new Event('closeAutoFocus')

    expect(content.onCloseAutoFocus).toBeTypeOf('function')
    content.onCloseAutoFocus?.(event)
    expect(wrapper.emitted('menuCloseAutoFocus')).toEqual([[event]])
  })

  it('renders a right-edge resize handle with pointer and double-click events', async () => {
    const wrapper = mountHeader({ resizing: true })
    const handle = wrapper.find('[data-resize-handle]')

    expect(handle.exists()).toBe(true)
    expect(handle.attributes('role')).toBeUndefined()
    expect(handle.attributes('aria-orientation')).toBeUndefined()
    expect(handle.attributes('aria-label')).toBeUndefined()
    expect(handle.attributes('aria-hidden')).toBe('true')
    expect(handle.attributes('title')).toBe(enMessages.resizeHint)
    expect(handle.classes().join(' ')).toContain('after:bg-primary')

    await handle.trigger('pointerdown')
    expect(wrapper.emitted('resizeStart')).toHaveLength(1)

    await handle.trigger('dblclick')
    expect(wrapper.emitted('fitWidth')).toHaveLength(1)

    const idle = mountHeader({ resizing: false })
    expect(idle.find('[data-resize-handle]').classes().join(' ')).toContain(
      'hover:after:bg-primary/60',
    )
  })
})
