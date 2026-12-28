<script lang="ts">
import type { ColumnFilter } from '../../core'

/** One column row in the toolbar's Columns menu. */
export interface TableToolbarColumnItem {
  id: string
  label: string
}

export interface TableToolbarProps {
  columns: readonly TableToolbarColumnItem[]
  hiddenIds: readonly string[]
  hasTotal?: boolean
  hideTotal?: boolean
  isLayoutModified?: boolean
  hasHeat?: boolean
  labels?: Readonly<Record<string, string>>
}
</script>

<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import UTooltip from '@nuxt/ui/components/Tooltip.vue'
import { computed } from 'vue'
import type { DropdownMenuItem } from '@nuxt/ui'
import { useTableI18n } from '../../core'
import TableColumnFilters from './TableColumnFilters.vue'
import TableHeatLegend from './TableHeatLegend.vue'

/**
 * A table's toolbar: Columns menu (optional Total row toggle, per-column
 * checkboxes kept open while toggling, Show all, Reset layout), the
 * fullscreen toggle, active filter chips, an optional heat legend, and the
 * `toolbar`, `toolbar-end` and `panel` slots.
 */
const props = withDefaults(defineProps<TableToolbarProps>(), {
  hasTotal: false,
  hideTotal: false,
  isLayoutModified: false,
  hasHeat: false,
  labels: undefined,
})

const emit = defineEmits<{
  toggleTotal: [shown: boolean]
  toggleColumn: [id: string, shown: boolean]
  showAll: []
  resetLayout: []
}>()

const fullscreen = defineModel<boolean>('fullscreen', { default: false })
const filters = defineModel<ColumnFilter[]>('filters', { required: true })
const openFilterId = defineModel<string | null>('openFilterId', { required: true })
const heatEnabled = defineModel<boolean>('heatEnabled', { required: true })
const hiddenTones = defineModel<ReadonlySet<number>>('hiddenTones', {
  required: true,
})

const { t } = useTableI18n()

const filterLabels = computed<Readonly<Record<string, string>>>(
  () =>
    props.labels ??
    Object.fromEntries(props.columns.map((column) => [column.id, column.label])),
)

const fullscreenLabel = computed(() =>
  fullscreen.value ? t('fullscreenExit') : t('fullscreen'),
)

// Several items are usually switched in a row: keep the menu open.
function stayOpen(event: Event): void {
  event.preventDefault()
}

const layoutMenu = computed<DropdownMenuItem[][]>(() => {
  const anyHidden = props.columns.some(({ id }) => props.hiddenIds.includes(id))

  return [
    ...(props.hasTotal
      ? [
          [
            {
              label: t('totalRow'),
              icon: 'i-lucide-sigma',
              type: 'checkbox' as const,
              checked: !props.hideTotal,
              onUpdateChecked: (checked: boolean) =>
                emit('toggleTotal', checked),
              onSelect: stayOpen,
            },
          ],
        ]
      : []),
    props.columns.map(({ id, label }) => ({
      label,
      type: 'checkbox' as const,
      checked: !props.hiddenIds.includes(id),
      onUpdateChecked: (checked: boolean) => emit('toggleColumn', id, checked),
      onSelect: stayOpen,
    })),
    [
      {
        label: t('showAll'),
        icon: 'i-heroicons-eye',
        disabled: !anyHidden,
        onSelect: () => emit('showAll'),
      },
      {
        label: t('resetLayout'),
        icon: 'i-heroicons-arrow-uturn-left',
        disabled: !props.isLayoutModified,
        onSelect: () => emit('resetLayout'),
      },
    ],
  ]
})
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-2">
    <div class="flex flex-wrap items-center gap-2">
      <UDropdownMenu
        :items="layoutMenu"
        :content="{ align: 'start' }"
        :ui="{ content: 'z-50' }"
      >
        <UButton
          size="xs"
          color="neutral"
          variant="outline"
          icon="i-heroicons-view-columns"
          :label="t('columns')"
        />
      </UDropdownMenu>

      <slot name="toolbar" />

      <UTooltip
        :text="fullscreenLabel"
        :ui="{ content: 'z-50' }"
      >
        <UButton
          size="xs"
          color="neutral"
          square
          :variant="fullscreen ? 'soft' : 'outline'"
          :icon="fullscreen ? 'i-lucide-minimize-2' : 'i-lucide-maximize-2'"
          :aria-label="fullscreenLabel"
          :aria-pressed="fullscreen"
          @click="fullscreen = !fullscreen"
        />
      </UTooltip>

      <TableColumnFilters
        v-model:filters="filters"
        v-model:open-id="openFilterId"
        :labels="filterLabels"
      />
    </div>

    <div class="flex flex-wrap items-center justify-end gap-2">
      <slot name="toolbar-end" />
      <TableHeatLegend
        v-if="hasHeat"
        v-model:enabled="heatEnabled"
        v-model:hidden="hiddenTones"
      />
    </div>
  </div>

  <slot name="panel" />
</template>
