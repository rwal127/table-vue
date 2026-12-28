<script setup lang="ts">
import USwitch from '@nuxt/ui/components/Switch.vue'
import { HEAT_STEPS, heatBackground, heatRange, useTableI18n } from '../../core'

/**
 * A table's heat map controls: a switch for the whole map, then its colors,
 * red (worse) first, each a toggle — a color switched off keeps its cells'
 * numbers but takes their tint away.
 */
const enabled = defineModel<boolean>('enabled', { required: true })
const hidden = defineModel<ReadonlySet<number>>('hidden', { required: true })

const { t } = useTableI18n()
const tones = Array.from({ length: HEAT_STEPS }, (_, index) => index + 1)

function toggle(tone: number): void {
  const next = new Set(hidden.value)
  if (!next.delete(tone)) {
    next.add(tone)
  }
  hidden.value = next
}

function rangeLabel(step: number): string {
  const [from, to] = heatRange(step)

  return `${from}–${to}%`
}

// A color stands for two ranges: its own where more is better, the mirrored
// one where more is worse.
function toneLabel(tone: number): string {
  return t('heatToneTitle', {
    better: rangeLabel(tone),
    worse: rangeLabel(HEAT_STEPS + 1 - tone),
  })
}
</script>

<template>
  <div
    class="flex flex-wrap items-center justify-end gap-1.5 text-xs text-muted"
    role="group"
    :aria-label="t('heatMap')"
  >
    <USwitch
      v-model="enabled"
      size="xs"
      :label="t('heatMap')"
      :aria-label="t('heatMap')"
      :ui="{ label: 'text-xs font-normal text-muted' }"
      class="me-2"
    />
    <span :class="enabled ? '' : 'opacity-40'">{{ t('heatWorse') }}</span>
    <button
      v-for="tone in tones"
      :key="tone"
      type="button"
      class="size-4 rounded-sm border border-default transition-opacity disabled:cursor-not-allowed pointer-coarse:size-6"
      :class="[
        !enabled
          ? 'opacity-20'
          : hidden.has(tone)
            ? 'cursor-pointer opacity-30'
            : 'cursor-pointer',
      ]"
      :style="{ backgroundColor: heatBackground(tone) }"
      :title="toneLabel(tone)"
      :aria-label="toneLabel(tone)"
      :aria-pressed="!hidden.has(tone)"
      :disabled="!enabled"
      @click="toggle(tone)"
    />
    <span :class="enabled ? '' : 'opacity-40'">{{ t('heatBetter') }}</span>
  </div>
</template>
