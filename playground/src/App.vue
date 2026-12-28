<script setup lang="ts">
/* global document */
import UApp from '@nuxt/ui/components/App.vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, shallowRef, watchEffect } from 'vue'
import { provideTableI18n, type TableLocale } from '../../src'
import AnalyticsHeatmapDemo from './demos/AnalyticsHeatmapDemo.vue'
import ServerTableDemo from './demos/ServerTableDemo.vue'

type DemoId = 'analytics' | 'server'

const locale = shallowRef<TableLocale>('en')
provideTableI18n({ locale })

const dark = shallowRef(false)

watchEffect(() => {
  if (typeof document === 'undefined') {
    return
  }

  document.documentElement.classList.toggle('dark', dark.value)
  document.documentElement.style.colorScheme = dark.value ? 'dark' : 'light'
})

const demo = shallowRef<DemoId>('analytics')
const isRussian = computed(() => locale.value === 'ru')
const text = computed(() => ({
  tagline: isRussian.value
    ? 'Синтетические данные · светлая и тёмная тема · EN/RU'
    : 'Synthetic data · light and dark theme · EN/RU',
  analyticsTab: isRussian.value ? 'Тепловая карта' : 'Analytics Heatmap',
  serverTab: isRussian.value ? 'Таблица сервера' : 'Server Table',
  themeToggle: dark.value
    ? isRussian.value
      ? 'Светлая тема'
      : 'Light theme'
    : isRussian.value
      ? 'Тёмная тема'
      : 'Dark theme',
}))
</script>

<template>
  <UApp>
    <div class="min-h-screen bg-default text-default">
      <header class="border-b border-default bg-elevated/40">
        <div class="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div class="min-w-0">
            <h1 class="text-base font-semibold text-highlighted">
              vue-tables playground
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

            <div
              class="flex items-center gap-1 rounded-lg border border-default p-0.5"
              role="group"
              aria-label="Locale"
            >
              <UButton
                data-testid="locale-en"
                size="xs"
                color="neutral"
                :variant="locale === 'en' ? 'solid' : 'ghost'"
                label="EN"
                :aria-pressed="locale === 'en'"
                @click="locale = 'en'"
              />
              <UButton
                data-testid="locale-ru"
                size="xs"
                color="neutral"
                :variant="locale === 'ru' ? 'solid' : 'ghost'"
                label="RU"
                :aria-pressed="locale === 'ru'"
                @click="locale = 'ru'"
              />
            </div>
          </div>
        </div>
      </header>

      <main class="mx-auto max-w-[1440px] px-4 py-4 sm:px-6">
        <AnalyticsHeatmapDemo v-if="demo === 'analytics'" />
        <ServerTableDemo v-else />
      </main>
    </div>
  </UApp>
</template>
