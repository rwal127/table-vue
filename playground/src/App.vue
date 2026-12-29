<script setup lang="ts">
import UApp from '@nuxt/ui/components/App.vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import type { DropdownMenuItem } from '@nuxt/ui'
import { useEventListener } from '@vueuse/core'
import { computed, shallowRef, watch, watchEffect } from 'vue'
import {
  TABLE_LOCALES,
  provideTableI18n,
  type TableLocale,
} from '../../src'
import AnalyticsHeatmapDemo from './demos/AnalyticsHeatmapDemo.vue'
import ServerTableDemo from './demos/ServerTableDemo.vue'

type DemoId = 'analytics' | 'server'

interface LanguageMeta {
  code: TableLocale
  short: string
  native: string
  tagline: string
  analyticsTab: string
  serverTab: string
  lightTheme: string
  darkTheme: string
  languageLabel: string
}

const LANGUAGES: readonly LanguageMeta[] = [
  {
    code: 'en',
    short: 'EN',
    native: 'English',
    tagline: 'Synthetic data · light and dark theme · 11 languages',
    analyticsTab: 'Analytics Heatmap',
    serverTab: 'Server Table',
    lightTheme: 'Light theme',
    darkTheme: 'Dark theme',
    languageLabel: 'Language',
  },
  {
    code: 'uk',
    short: 'UK',
    native: 'Українська',
    tagline: 'Синтетичні дані · світла й темна тема · 11 мов',
    analyticsTab: 'Теплова карта',
    serverTab: 'Таблиця сервера',
    lightTheme: 'Світла тема',
    darkTheme: 'Темна тема',
    languageLabel: 'Мова',
  },
  {
    code: 'ru',
    short: 'RU',
    native: 'Русский',
    tagline: 'Синтетические данные · светлая и тёмная тема · 11 языков',
    analyticsTab: 'Тепловая карта',
    serverTab: 'Таблица сервера',
    lightTheme: 'Светлая тема',
    darkTheme: 'Тёмная тема',
    languageLabel: 'Язык',
  },
  {
    code: 'es',
    short: 'ES',
    native: 'Español',
    tagline: 'Datos sintéticos · tema claro y oscuro · 11 idiomas',
    analyticsTab: 'Mapa de calor',
    serverTab: 'Tabla de servidor',
    lightTheme: 'Tema claro',
    darkTheme: 'Tema oscuro',
    languageLabel: 'Idioma',
  },
  {
    code: 'de',
    short: 'DE',
    native: 'Deutsch',
    tagline: 'Synthetische Daten · helles und dunkles Design · 11 Sprachen',
    analyticsTab: 'Heatmap-Analyse',
    serverTab: 'Servertabelle',
    lightTheme: 'Helles Design',
    darkTheme: 'Dunkles Design',
    languageLabel: 'Sprache',
  },
  {
    code: 'fr',
    short: 'FR',
    native: 'Français',
    tagline: 'Données synthétiques · thème clair et sombre · 11 langues',
    analyticsTab: 'Carte thermique',
    serverTab: 'Table serveur',
    lightTheme: 'Thème clair',
    darkTheme: 'Thème sombre',
    languageLabel: 'Langue',
  },
  {
    code: 'pt',
    short: 'PT',
    native: 'Português',
    tagline: 'Dados sintéticos · tema claro e escuro · 11 idiomas',
    analyticsTab: 'Mapa de calor',
    serverTab: 'Tabela do servidor',
    lightTheme: 'Tema claro',
    darkTheme: 'Tema escuro',
    languageLabel: 'Idioma',
  },
  {
    code: 'it',
    short: 'IT',
    native: 'Italiano',
    tagline: 'Dati sintetici · tema chiaro e scuro · 11 lingue',
    analyticsTab: 'Mappa di calore',
    serverTab: 'Tabella server',
    lightTheme: 'Tema chiaro',
    darkTheme: 'Tema scuro',
    languageLabel: 'Lingua',
  },
  {
    code: 'ja',
    short: 'JA',
    native: '日本語',
    tagline: '合成データ · ライト / ダークテーマ · 11言語',
    analyticsTab: 'ヒートマップ分析',
    serverTab: 'サーバーテーブル',
    lightTheme: 'ライトテーマ',
    darkTheme: 'ダークテーマ',
    languageLabel: '言語',
  },
  {
    code: 'zh',
    short: 'ZH',
    native: '中文',
    tagline: '模拟数据 · 浅色 / 深色主题 · 11 种语言',
    analyticsTab: '热力图分析',
    serverTab: '服务端表格',
    lightTheme: '浅色主题',
    darkTheme: '深色主题',
    languageLabel: '语言',
  },
  {
    code: 'ko',
    short: 'KO',
    native: '한국어',
    tagline: '합성 데이터 · 라이트 / 다크 테마 · 11개 언어',
    analyticsTab: '히트맵 분석',
    serverTab: '서버 테이블',
    lightTheme: '라이트 테마',
    darkTheme: '다크 테마',
    languageLabel: '언어',
  },
]

const params =
  typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search)
    : null
const embed = params?.get('embed') === '1'
const requestedLocale = params?.get('locale') ?? ''
const initialLocale: TableLocale = (TABLE_LOCALES as readonly string[]).includes(
  requestedLocale,
)
  ? (requestedLocale as TableLocale)
  : 'en'

const locale = shallowRef<TableLocale>(initialLocale)
provideTableI18n({ locale })

const dark = shallowRef(params?.get('theme') === 'dark')

watchEffect(() => {
  if (typeof document === 'undefined') {
    return
  }

  document.documentElement.classList.toggle('dark', dark.value)
  document.documentElement.style.colorScheme = dark.value ? 'dark' : 'light'
})

const demo = shallowRef<DemoId>(
  params?.get('demo') === 'server' ? 'server' : 'analytics',
)
const fullscreen = shallowRef(false)

watch(demo, () => {
  fullscreen.value = false
})

// Notify same-origin embedding pages (such as a showcase iframe) when
// in-page fullscreen opens or closes so the parent can expand the frame.
watch(fullscreen, (open) => {
  if (typeof window !== 'undefined' && window.parent !== window) {
    window.parent.postMessage(
      { type: 'table-vue:fullscreen', open },
      window.location.origin,
    )
  }
})

useEventListener(
  () => (typeof window === 'undefined' ? null : window),
  'message',
  (event: MessageEvent) => {
    if (
      event.origin === window.location.origin &&
      event.data?.type === 'table-vue:exit-fullscreen'
    ) {
      fullscreen.value = false
    }
  },
)

const activeLanguage = computed<LanguageMeta>(
  () => LANGUAGES.find((item) => item.code === locale.value) ?? LANGUAGES[0]!,
)

const languageItems = computed<DropdownMenuItem[][]>(() => [
  LANGUAGES.map((item) => ({
    label: `${item.native} (${item.short})`,
    type: 'checkbox' as const,
    checked: locale.value === item.code,
    onSelect: () => {
      locale.value = item.code
    },
  })),
])

const text = computed(() => ({
  tagline: activeLanguage.value.tagline,
  analyticsTab: activeLanguage.value.analyticsTab,
  serverTab: activeLanguage.value.serverTab,
  themeToggle: dark.value
    ? activeLanguage.value.lightTheme
    : activeLanguage.value.darkTheme,
}))
</script>

<template>
  <UApp>
    <div class="min-h-screen bg-default text-default">
      <header class="border-b border-default bg-elevated/40">
        <div
          class="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-4 sm:px-6"
          :class="embed ? 'justify-end py-2' : 'justify-between py-3'"
        >
          <div
            v-if="!embed"
            class="min-w-0"
          >
            <h1 class="text-base font-semibold text-highlighted">
              table-vue playground
            </h1>
            <p class="text-xs text-muted">
              {{ text.tagline }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <div
              class="flex items-center gap-1 rounded-lg border border-default p-0.5"
              role="group"
              aria-label="Demos"
            >
              <UButton
                data-testid="tab-analytics"
                size="xs"
                color="neutral"
                :variant="demo === 'analytics' ? 'solid' : 'ghost'"
                :label="text.analyticsTab"
                :aria-pressed="demo === 'analytics'"
                @click="demo = 'analytics'"
              />
              <UButton
                data-testid="tab-server"
                size="xs"
                color="neutral"
                :variant="demo === 'server' ? 'solid' : 'ghost'"
                :label="text.serverTab"
                :aria-pressed="demo === 'server'"
                @click="demo = 'server'"
              />
            </div>

            <UButton
              data-testid="theme-toggle"
              size="xs"
              color="neutral"
              variant="outline"
              :label="text.themeToggle"
              @click="dark = !dark"
            />

            <UDropdownMenu
              :items="languageItems"
              :content="{ align: 'end' }"
              :ui="{ content: 'z-50 min-w-44' }"
            >
              <UButton
                data-testid="locale-menu"
                size="xs"
                color="neutral"
                variant="outline"
                icon="i-lucide-languages"
                :label="activeLanguage.short"
                :aria-label="activeLanguage.languageLabel"
              />
            </UDropdownMenu>
          </div>
        </div>
      </header>

      <main class="mx-auto max-w-[1440px] px-4 py-4 sm:px-6">
        <AnalyticsHeatmapDemo
          v-if="demo === 'analytics'"
          v-model:fullscreen="fullscreen"
        />
        <ServerTableDemo
          v-else
          v-model:fullscreen="fullscreen"
        />
      </main>
    </div>
  </UApp>
</template>
