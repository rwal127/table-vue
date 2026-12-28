import {
  computed,
  getCurrentInstance,
  inject,
  provide,
  toValue,
  type ComputedRef,
  type InjectionKey,
  type MaybeRefOrGetter,
} from 'vue'
import {
  enMessages,
  formatMessage,
  ruMessages,
  type TableLocale,
  type TableMessages,
} from '../i18n/messages'

export interface TableI18nOptions {
  locale?: MaybeRefOrGetter<TableLocale | undefined>
  messages?: MaybeRefOrGetter<Partial<TableMessages> | undefined>
}

export interface TableI18nContext {
  locale: ComputedRef<TableLocale>
  messages: ComputedRef<TableMessages>
  t: (
    key: keyof TableMessages,
    params?: Readonly<Record<string, string | number>>,
  ) => string
}

export const TABLE_I18N_KEY: InjectionKey<TableI18nContext> = Symbol('vue-tables:i18n')

const BUILT_IN: Record<TableLocale, TableMessages> = {
  en: enMessages,
  ru: ruMessages,
}

const providerOptions = new WeakMap<TableI18nContext, TableI18nOptions>()

function resolveLocale(locale: TableLocale | undefined): TableLocale {
  return locale === 'ru' ? 'ru' : 'en'
}

function mergeMessages(
  locale: TableLocale,
  ...overrides: Array<Partial<TableMessages> | undefined>
): TableMessages {
  const base = BUILT_IN[locale] ?? enMessages
  const merged: TableMessages = { ...base }
  const keys = Object.keys(base) as Array<keyof TableMessages>

  for (const override of overrides) {
    if (override === undefined) {
      continue
    }

    for (const key of keys) {
      const value = override[key]

      if (typeof value === 'string') {
        merged[key] = value
      }
    }
  }

  return merged
}

function createContext(
  resolveLocaleValue: () => TableLocale | undefined,
  resolveOverrides: () => Array<Partial<TableMessages> | undefined>,
): TableI18nContext {
  const locale = computed<TableLocale>(() => resolveLocale(resolveLocaleValue()))
  const messages = computed<TableMessages>(() =>
    mergeMessages(locale.value, ...resolveOverrides()),
  )
  const t = (
    key: keyof TableMessages,
    params?: Readonly<Record<string, string | number>>,
  ): string => formatMessage(messages.value[key], params)

  return { locale, messages, t }
}

/** Provide app-level table i18n defaults to every descendant table. */
export function provideTableI18n(
  options: TableI18nOptions = {},
): TableI18nContext {
  const context = createContext(
    () => toValue(options.locale),
    () => [toValue(options.messages)],
  )
  providerOptions.set(context, options)

  if (getCurrentInstance() !== null) {
    provide(TABLE_I18N_KEY, context)
  }

  return context
}

/**
 * Resolve table messages and a `t(key, params?)` helper. Per-table overrides
 * win over app-level `provideTableI18n`, and partial message overrides fall
 * back to the active locale's built-in dictionary.
 */
export function useTableI18n(
  overrides: TableI18nOptions = {},
): TableI18nContext {
  const injected = inject(TABLE_I18N_KEY, null)
  const provider = injected === null ? undefined : providerOptions.get(injected)

  const context = createContext(
    () =>
      toValue(overrides.locale) ??
      (provider ? toValue(provider.locale) : undefined) ??
      injected?.locale.value,
    () => [
      provider ? toValue(provider.messages) : injected?.messages.value,
      toValue(overrides.messages),
    ],
  )

  return context
}
