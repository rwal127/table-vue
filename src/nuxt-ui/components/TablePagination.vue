<script lang="ts">
export interface TablePaginationProps {
  /** 1-indexed current page. */
  page: number
  pageSize: number
  total: number
}
</script>

<script setup lang="ts">
import UPagination from '@nuxt/ui/components/Pagination.vue'
import { computed } from 'vue'
import { useTableI18n } from '../../core'

/**
 * Pagination controls for client or server pagination: a localized row-range
 * summary and Nuxt UI's `UPagination` when there is more than one page.
 */
const props = defineProps<TablePaginationProps>()

const emit = defineEmits<{
  'update:page': [page: number]
}>()

const { t } = useTableI18n()

const pageCount = computed(() =>
  Math.max(1, Math.ceil(props.total / Math.max(1, props.pageSize))),
)

const from = computed(() =>
  props.total === 0
    ? 0
    : Math.min(
        (Math.max(1, props.page) - 1) * props.pageSize + 1,
        props.total,
      ),
)

const to = computed(() => Math.min(props.page * props.pageSize, props.total))

const summary = computed(() =>
  t('paginationSummary', {
    from: from.value,
    to: to.value,
    total: props.total,
  }),
)
</script>

<template>
  <div
    v-if="total > 0"
    class="flex flex-wrap items-center justify-end gap-3"
  >
    <p class="text-sm text-muted tabular-nums">
      {{ summary }}
    </p>
    <UPagination
      v-if="pageCount > 1"
      size="xs"
      :page="page"
      :items-per-page="pageSize"
      :total="total"
      @update:page="(next: number) => emit('update:page', next)"
    />
  </div>
</template>
