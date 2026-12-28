/* eslint-disable vue/one-component-per-file */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { mount, type VueWrapper } from '@vue/test-utils'
import { provideTableI18n } from '../../src/core'
import InPageFullscreen from '../../src/nuxt-ui/components/InPageFullscreen.vue'

vi.mock('@nuxt/ui/components/Button.vue', () => ({
  default: defineComponent({
    name: 'UButton',
    props: {
      icon: { type: String, default: undefined },
      color: { type: String, default: undefined },
      variant: { type: String, default: undefined },
      size: { type: String, default: undefined },
      square: { type: Boolean, default: false },
      label: { type: String, default: undefined },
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

vi.mock('@nuxt/ui/components/Kbd.vue', () => ({
  default: defineComponent({
    name: 'UKbd',
    props: { value: { type: String, default: '' } },
    setup(props) {
      return () => h('kbd', props.value)
    },
  }),
}))

function keydown(key: string): KeyboardEvent {
  return new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
}

let wrapper: VueWrapper | null = null

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
})

describe('InPageFullscreen', () => {
  it('keeps default slot content mounted across open and close', async () => {
    wrapper = mount(InPageFullscreen, {
      props: { open: false },
      slots: { default: '<p data-test="content">Table content</p>' },
    })

    expect(wrapper.find('[data-test="content"]').exists()).toBe(true)
    expect(wrapper.find('kbd').exists()).toBe(false)

    await wrapper.setProps({ open: true })
    expect(wrapper.find('[data-test="content"]').exists()).toBe(true)
    expect(wrapper.find('kbd').exists()).toBe(true)
    expect(wrapper.classes()).toContain('fixed')

    await wrapper.setProps({ open: false })
    expect(wrapper.find('[data-test="content"]').exists()).toBe(true)
    expect(wrapper.find('kbd').exists()).toBe(false)
    expect(wrapper.classes()).not.toContain('fixed')
  })

  it('shows the title in the layer bar', () => {
    wrapper = mount(InPageFullscreen, {
      props: { open: true, title: 'Analytics' },
    })

    expect(wrapper.text()).toContain('Analytics')
  })

  it('renders start and center slots in the layer bar', () => {
    wrapper = mount(InPageFullscreen, {
      props: { open: true, title: 'Analytics' },
      slots: {
        start: '<span data-test="start">Start control</span>',
        center: '<span data-test="center">Center control</span>',
        default: '<div data-test="body">Body</div>',
      },
    })

    expect(wrapper.find('[data-test="start"]').text()).toBe('Start control')
    expect(wrapper.text()).not.toContain('Analytics')
    expect(wrapper.find('[data-test="center"]').text()).toBe('Center control')
    expect(wrapper.find('[data-test="body"]').exists()).toBe(true)
  })

  it('closes on Escape when no dismissable layer is open', async () => {
    wrapper = mount(InPageFullscreen, {
      props: { open: true },
      attachTo: document.body,
    })

    const layer = document.createElement('div')
    layer.dataset.dismissableLayer = ''
    document.body.appendChild(layer)

    document.dispatchEvent(keydown('Escape'))
    expect(wrapper.emitted('update:open')).toBeUndefined()

    layer.remove()
    document.dispatchEvent(keydown('Escape'))
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('ignores non-Escape, prevented, and composing key events', () => {
    wrapper = mount(InPageFullscreen, {
      props: { open: true },
      attachTo: document.body,
    })

    document.dispatchEvent(keydown('Enter'))

    const prevented = keydown('Escape')
    prevented.preventDefault()
    document.dispatchEvent(prevented)

    const composing = new KeyboardEvent('keydown', {
      key: 'Escape',
      isComposing: true,
    })
    document.dispatchEvent(composing)

    expect(wrapper.emitted('update:open')).toBeUndefined()
  })

  it('closes when the close button is clicked', async () => {
    wrapper = mount(InPageFullscreen, {
      props: { open: true },
    })

    const close = wrapper.find('button')
    expect(close.attributes('aria-label')).toBe('Close')

    await close.trigger('click')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('uses Russian close label when provided globally', () => {
    const Provider = defineComponent({
      setup() {
        provideTableI18n({ locale: 'ru' })
        return () => h(InPageFullscreen, { open: true })
      },
    })
    wrapper = mount(Provider)
    expect(wrapper.find('button').attributes('aria-label')).toBe('Закрыть')
  })

  it('restores focus to the previously active element after closing', async () => {
    const trigger = document.createElement('button')
    trigger.textContent = 'Trigger'
    document.body.appendChild(trigger)
    trigger.focus()
    expect(document.activeElement).toBe(trigger)

    wrapper = mount(InPageFullscreen, {
      props: { open: false },
      attachTo: document.body,
    })

    await wrapper.setProps({ open: true })
    await nextTick()

    const active = document.activeElement
    expect(active).toBeInstanceOf(HTMLElement)
    ;(active as HTMLElement | null)?.blur()

    await wrapper.setProps({ open: false })
    await nextTick()
    await nextTick()

    expect(document.activeElement).toBe(trigger)
  })

  it('does not steal focus if another element took it while open', async () => {
    const trigger = document.createElement('button')
    const other = document.createElement('button')
    document.body.append(trigger, other)
    trigger.focus()

    wrapper = mount(InPageFullscreen, {
      props: { open: false },
      attachTo: document.body,
    })

    await wrapper.setProps({ open: true })
    await nextTick()
    other.focus()

    await wrapper.setProps({ open: false })
    await nextTick()
    await nextTick()

    expect(document.activeElement).toBe(other)
  })
})
