/* eslint-disable vue/one-component-per-file */
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import {
  TABLE_I18N_KEY,
  enMessages,
  provideTableI18n,
  ruMessages,
  useTableI18n,
} from '../../../src/core'
import type { TableI18nContext } from '../../../src/core'

describe('useTableI18n', () => {
  it('defaults to English and interpolates parameters', () => {
    const i18n = useTableI18n()

    expect(i18n.locale.value).toBe('en')
    expect(i18n.messages.value).toEqual(enMessages)
    expect(i18n.t('columns')).toBe('Columns')
    expect(i18n.t('paginationSummary', { from: 1, to: 10, total: 50 })).toBe(
      'Showing 1–10 of 50',
    )
    expect(i18n.t('paginationSummary')).toBe('Showing :from–:to of :total')
  })

  it('uses built-in messages for each locale and merges partial overrides', () => {
    const locale = ref<'en' | 'ru'>('ru')
    const messages = ref<Partial<typeof ruMessages>>({
      columns: 'Колонки!',
    })
    const i18n = useTableI18n({ locale, messages })

    expect(i18n.locale.value).toBe('ru')
    expect(i18n.messages.value.showAll).toBe(ruMessages.showAll)
    expect(i18n.messages.value.columns).toBe('Колонки!')
    expect(i18n.t('columns')).toBe('Колонки!')
    expect(i18n.t('showAll')).toBe('Показать все')
    expect(i18n.t('rankTitle', { label: 'A', count: 2, below: 1, others: 4 })).toBe(
      'A · 2 · больше, чем у 1 из 4 остальных строк',
    )
  })

  it('updates reactively when locale and message overrides change', async () => {
    const locale = ref<'en' | 'ru'>('en')
    const messages = ref<Partial<typeof enMessages>>({ hide: 'Conceal' })
    const i18n = useTableI18n({ locale, messages })

    expect(i18n.t('hide')).toBe('Conceal')
    expect(i18n.t('columns')).toBe('Columns')

    locale.value = 'ru'
    await nextTick()
    expect(i18n.locale.value).toBe('ru')
    expect(i18n.t('columns')).toBe('Колонки')
    // A key the override provides still wins over the new base locale.
    expect(i18n.t('hide')).toBe('Conceal')

    messages.value = { hide: 'Спрятать' }
    await nextTick()
    expect(i18n.t('hide')).toBe('Спрятать')
    expect(i18n.messages.value.empty).toBe(ruMessages.empty)
  })

  it('provideTableI18n makes defaults available to descendants', async () => {
    const captured: { child: TableI18nContext | null } = { child: null }
    const locale = ref<'en' | 'ru'>('ru')
    const messages = ref<Partial<typeof ruMessages>>({ columns: 'Заголовки' })
    const Child = defineComponent({
      setup() {
        captured.child = useTableI18n()
        return () => h('div', captured.child?.t('columns'))
      },
    })
    const Parent = defineComponent({
      setup() {
        provideTableI18n({ locale, messages })
        return () => h(Child)
      },
    })
    const wrapper = mount(Parent)

    expect(captured.child?.locale.value).toBe('ru')
    expect(wrapper.text()).toBe('Заголовки')
    expect(captured.child?.t('showAll')).toBe(ruMessages.showAll)
    expect(captured.child?.messages.value.columns).toBe('Заголовки')

    locale.value = 'en'
    await nextTick()
    expect(captured.child?.locale.value).toBe('en')
    expect(wrapper.text()).toBe('Заголовки')
    expect(captured.child?.t('showAll')).toBe(enMessages.showAll)

    wrapper.unmount()
  })

  it('per-table overrides win over app-level provideTableI18n', () => {
    const captured: { child: TableI18nContext | null } = { child: null }
    const Child = defineComponent({
      setup() {
        captured.child = useTableI18n({
          messages: { hide: 'Child hide' },
        })
        return () => h('div')
      },
    })
    const Provider = defineComponent({
      setup() {
        provideTableI18n({
          locale: 'ru',
          messages: { columns: 'Provider columns', hide: 'Provider hide' },
        })
        return () => h(Child)
      },
    })
    const wrapper = mount(Provider)

    expect(captured.child?.locale.value).toBe('ru')
    expect(captured.child?.t('columns')).toBe('Provider columns')
    expect(captured.child?.t('hide')).toBe('Child hide')
    expect(captured.child?.t('showAll')).toBe(ruMessages.showAll)
    wrapper.unmount()
  })

  it('provides the context under TABLE_I18N_KEY', () => {
    const captured: {
      injected: TableI18nContext | null
      provided: TableI18nContext | null
    } = { injected: null, provided: null }
    const Child = defineComponent({
      setup() {
        captured.injected = useTableI18n()
        return () => h('div')
      },
    })
    const Parent = defineComponent({
      setup() {
        captured.provided = provideTableI18n()
        return () => h(Child)
      },
    })
    const wrapper = mount(Parent)
    expect(captured.injected).not.toBeNull()
    expect(captured.provided).not.toBeNull()
    expect(captured.injected?.locale.value).toBe(captured.provided?.locale.value)
    expect(captured.injected?.t('filter')).toBe(captured.provided?.t('filter'))
    expect(TABLE_I18N_KEY).toBeDefined()
    wrapper.unmount()
  })
})
