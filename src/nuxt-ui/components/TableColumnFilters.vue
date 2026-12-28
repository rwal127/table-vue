<script lang="ts">
import type { ColumnFilter } from '../../core'

export interface TableColumnFiltersProps {
  /** Each filter's column name. */
  labels: Readonly<Record<string, string>>
}
</script>

<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import UInput from '@nuxt/ui/components/Input.vue'
import UPopover from '@nuxt/ui/components/Popover.vue'
import { isFilterActive, useTableI18n } from '../../core'

/**
 * The column filters of a table as chips in its toolbar: each names its
 * column and what it lets through, and opens a popover to type into — some
 * text, or a range of numbers or percentages. The filters are the parent's;
 * a change replaces one.
 */
const props = defineProps<TableColumnFiltersProps>()
const filters = defineModel<ColumnFilter[]>('filters', { required: true })
/** The filter whose popover is open. */
const openId = defineModel<string | null>('openId', { required: true })

const { t } = useTableI18n()

function update(
  id: string,
  changes: Partial<Pick<ColumnFilter, 'text' | 'min' | 'max'>>,
): void {
  filters.value = filters.value.map((filter) =>
    filter.id === id ? { ...filter, ...changes } : filter,
  )
}

function remove(id: string): void {
  filters.value = filters.value.filter((filter) => filter.id !== id)
  if (openId.value === id) {
    openId.value = null
  }
}

function clear(): void {
  filters.value = []
  openId.value = null
}

function setOpen(id: string, open: boolean): void {
  if (open) {
    openId.value = id
  } else if (openId.value === id) {
    openId.value = null
  }
}

function summary(filter: ColumnFilter): string {
  const label = props.labels[filter.id] ?? filter.id

  if (!isFilterActive(filter)) {
    return `${label}: ${t('filterAny')}`
  }

  if (filter.kind === 'text') {
    return `${label}: «${filter.text.trim()}»`
  }

  const unit = filter.kind === 'percent' ? '%' : ''
  const min = String(filter.min).trim()
  const max = String(filter.max).trim()

  if (min !== '' && max !== '') {
    return `${label}: ${min}–${max}${unit}`
  }

  return min !== ''
    ? `${label}: ≥ ${min}${unit}`
    : `${label}: ≤ ${max}${unit}`
}
</script>

<template>
  <UPopover
    v-for="filter in filters"
    :key="filter.id"
    :open="openId === filter.id"
    :content="{ align: 'start', sideOffset: 6 }"
    :ui="{ content: 'z-50' }"
    @update:open="(open: boolean) => setOpen(filter.id, open)"
  >
    <UButton
      size="xs"
      color="neutral"
      :variant="isFilterActive(filter) ? 'soft' : 'outline'"
      icon="i-heroicons-funnel"
      trailing-icon="i-heroicons-chevron-down"
      :label="summary(filter)"
    />

    <template #content>
      <div class="flex w-64 flex-col gap-2 p-3">
        <p class="text-xs text-muted">
          {{ labels[filter.id] ?? filter.id }}
        </p>

        <UInput
          v-if="filter.kind === 'text'"
          :model-value="filter.text"
          size="sm"
          autofocus
          :placeholder="t('filterContains')"
          @update:model-value="
            (value: unknown) => update(filter.id, { text: String(value ?? '') })
          "
        />
        <div
          v-else
          class="flex items-center gap-2"
        >
          <UInput
            :model-value="filter.min"
            size="sm"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            autofocus
            class="w-full"
            :placeholder="t('filterFrom')"
            @update:model-value="
              (value: unknown) => update(filter.id, { min: String(value ?? '') })
            "
          />
          <span class="text-muted">–</span>
          <UInput
            :model-value="filter.max"
            size="sm"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            class="w-full"
            :placeholder="t('filterTo')"
            @update:model-value="
              (value: unknown) => update(filter.id, { max: String(value ?? '') })
            "
          />
          <span
            v-if="filter.kind === 'percent'"
            class="text-sm text-muted"
          >%</span>
        </div>

        <UButton
          size="xs"
          color="neutral"
          variant="ghost"
          icon="i-heroicons-x-mark"
          class="self-start"
          :label="t('filterRemove')"
          @click="remove(filter.id)"
        />
      </div>
    </template>
  </UPopover>

  <UButton
    v-if="filters.length > 1"
    size="xs"
    color="neutral"
    variant="link"
    :label="t('filtersClear')"
    @click="clear"
  />
</template>
