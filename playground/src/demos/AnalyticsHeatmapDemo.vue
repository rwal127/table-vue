<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, shallowRef } from 'vue'
import { DataTable, useHeatColumns, type TableColumnDef } from '../../../src'
import {
  analyticsInitialTotal,
  analyticsRows,
  analyticsTotal,
  blankAnalyticsRow,
  bounceShare,
  conversionShare,
  newVisitorShare,
  type AnalyticsRow,
} from '../data/mockAnalytics'

type LoadMode = 'loaded' | 'initial-skeleton' | 'loading-values'

const mode = shallowRef<LoadMode>('loaded')
const fullscreen = defineModel<boolean>('fullscreen', { default: false })
const ready = computed(() => mode.value !== 'initial-skeleton')
const loading = computed(() => mode.value === 'loading-values')

const placeholderRows = analyticsRows.length + 1

const { shareColumn, rankColumn } = useHeatColumns<AnalyticsRow>()

const columns = computed<TableColumnDef<AnalyticsRow>[]>(() => [
  {
    id: 'team',
    label: 'Team',
    icon: 'i-lucide-users',
    filter: 'text',
    filterValue: (row) => row.team,
    sortable: true,
    skeleton: 'name',
  },
  {
    id: 'region',
    label: 'Region',
    icon: 'i-lucide-map-pin',
    filter: 'text',
    filterValue: (row) => row.region,
    sortable: true,
    skeleton: 'text',
  },
  rankColumn({
    id: 'sessions',
    label: 'Sessions',
    icon: 'i-lucide-activity',
    value: (row) => row.sessions,
    description: 'Synthetic session count, colored by rank across every row.',
  }),
  rankColumn({
    id: 'signups',
    label: 'Signups',
    icon: 'i-lucide-user-plus',
    value: (row) => row.signups,
    description: 'Synthetic signup count, colored by rank across every row.',
  }),
  shareColumn({
    id: 'conversion',
    label: 'Goal completion',
    icon: 'i-lucide-target',
    polarity: 'positive',
    count: (row) => row.conversions,
    share: (row) => conversionShare(row),
    title: (row) =>
      `Goal completion · ${conversionShare(row)}% · ${row.conversions} conversions`,
    description: 'Share of sessions that completed the goal; higher is better.',
  }),
  shareColumn({
    id: 'bounce',
    label: 'Bounce rate',
    icon: 'i-lucide-log-out',
    polarity: 'negative',
    count: (row) => row.bounces,
    share: (row) => bounceShare(row),
    title: (row) => `Bounce rate · ${bounceShare(row)}% · ${row.bounces} bounces`,
    description: 'Share of sessions that bounced; higher is worse.',
  }),
  shareColumn({
    id: 'newVisitors',
    label: 'New visitor mix',
    icon: 'i-lucide-sparkles',
    polarity: 'neutral',
    count: (row) => row.newVisitors,
    share: (row) => newVisitorShare(row),
    title: (row) =>
      `New visitor mix · ${newVisitorShare(row)}% · ${row.newVisitors} new visitors`,
    description: 'Share of new visitors; neither higher nor lower is better.',
  }),
])

const totalOf = (rows: AnalyticsRow[]): AnalyticsRow => analyticsTotal(rows)
</script>

<template>
  <section
    data-testid="analytics-demo"
    class="space-y-3"
  >
    <div class="flex flex-wrap items-end justify-between gap-2">
      <div class="min-w-0">
        <h2 class="text-sm font-semibold text-highlighted">
          Analytics Heatmap
        </h2>
        <p class="text-xs text-muted">
          Share columns cover positive, negative and neutral polarities; rank
          columns compare raw counts; the pinned total recomputes under client
          filters.
        </p>
      </div>

      <div
        class="flex h-8 items-center gap-1"
        role="group"
        aria-label="Skeleton modes"
      >
        <UButton
          data-testid="mode-loaded"
          size="xs"
          color="neutral"
          :variant="mode === 'loaded' ? 'solid' : 'outline'"
          label="Loaded"
          @click="mode = 'loaded'"
        />
        <UButton
          data-testid="mode-initial-skeleton"
          size="xs"
          color="neutral"
          :variant="mode === 'initial-skeleton' ? 'solid' : 'outline'"
          label="Initial skeleton"
          @click="mode = 'initial-skeleton'"
        />
        <UButton
          data-testid="mode-loading"
          size="xs"
          color="neutral"
          :variant="mode === 'loading-values' ? 'solid' : 'outline'"
          label="Loading values"
          @click="mode = 'loading-values'"
        />
      </div>
    </div>

    <DataTable
      v-model:fullscreen="fullscreen"
      :columns="columns"
      :rows="analyticsRows"
      :total="analyticsInitialTotal"
      :total-of="totalOf"
      :ready="ready"
      :loading="loading"
      :placeholder-rows="placeholderRows"
      :blank-row="blankAnalyticsRow"
      layout-key="vt-playground-analytics"
      :default-pin-left="['team']"
      title="Analytics Heatmap"
    >
      <template #toolbar>
        <span
          data-testid="analytics-hint"
          class="text-xs text-muted"
        >
          Pinned total row
        </span>
      </template>

      <template #fullscreen-start>
        <span
          data-testid="fullscreen-start"
          class="text-sm font-semibold text-highlighted"
        >
          Analytics Heatmap
        </span>
      </template>

      <template #fullscreen-center>
        <span
          data-testid="fullscreen-center"
          class="text-xs text-muted"
        >
          Pinned total · share &amp; rank heatmaps
        </span>
      </template>
    </DataTable>
  </section>
</template>
