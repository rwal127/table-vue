/* eslint-disable vue/one-component-per-file */
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { provideTableI18n } from '../../src/core'
import TablePagination from '../../src/nuxt-ui/components/TablePagination.vue'

vi.mock('@nuxt/ui/components/Pagination.vue', () => ({
  default: defineComponent({
    name: 'UPagination',
    props: {
      page: { type: Number, required: true },
      itemsPerPage: { type: Number, required: true },
      total: { type: Number, required: true },
      size: { type: String, default: undefined },
    },
    emits: ['update:page'],
    setup(props, { emit }) {
      return () =>
        h(
          'button',
          {
            type: 'button',
            class: 'next-page',
            onClick: () => emit('update:page', props.page + 1),
          },
          `Page ${props.page}`,
        )
    },
  }),
}))

describe('TablePagination', () => {
  it('shows the localized range summary and pagination controls', async () => {
    const wrapper = mount(TablePagination, {
      props: { page: 1, pageSize: 10, total: 25 },
    })

    expect(wrapper.find('p').text()).toBe('Showing 1–10 of 25')
    const pagination = wrapper.findComponent({ name: 'UPagination' })
    expect(pagination.exists()).toBe(true)
    expect(pagination.props()).toMatchObject({
      page: 1,
      itemsPerPage: 10,
      total: 25,
      size: 'xs',
    })

    await wrapper.find('.next-page').trigger('click')
    expect(wrapper.emitted('update:page')).toEqual([[2]])
  })

  it('computes ranges for middle and last pages', () => {
    const middle = mount(TablePagination, {
      props: { page: 2, pageSize: 10, total: 25 },
    })
    expect(middle.find('p').text()).toBe('Showing 11–20 of 25')

    const last = mount(TablePagination, {
      props: { page: 3, pageSize: 10, total: 25 },
    })
    expect(last.find('p').text()).toBe('Showing 21–25 of 25')
  })

  it('clamps the range when the page exceeds the total', () => {
    const wrapper = mount(TablePagination, {
      props: { page: 4, pageSize: 10, total: 25 },
    })
    expect(wrapper.find('p').text()).toBe('Showing 25–25 of 25')
  })

  it('renders nothing when there is no data', () => {
    const wrapper = mount(TablePagination, {
      props: { page: 1, pageSize: 10, total: 0 },
    })

    expect(wrapper.find('p').exists()).toBe(false)
    expect(wrapper.find('.next-page').exists()).toBe(false)
  })

  it('shows the summary without pagination for a single page', () => {
    const wrapper = mount(TablePagination, {
      props: { page: 1, pageSize: 10, total: 5 },
    })

    expect(wrapper.find('p').text()).toBe('Showing 1–5 of 5')
    expect(wrapper.findComponent({ name: 'UPagination' }).exists()).toBe(false)
  })

  it('localizes the summary through table i18n', () => {
    const Provider = defineComponent({
      name: 'PaginationProvider',
      setup() {
        provideTableI18n({ locale: 'ru' })
        return () => h(TablePagination, { page: 1, pageSize: 10, total: 25 })
      },
    })
    const wrapper = mount(Provider)

    expect(wrapper.find('p').text()).toBe('Показано 1–10 из 25')
  })
})
