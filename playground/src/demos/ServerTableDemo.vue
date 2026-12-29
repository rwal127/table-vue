<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, shallowRef } from 'vue'
import {
  DataTable,
  type TableColumnDef,
  type TableSortItem,
} from '../../../src'
import { mockUsers, type PlaygroundUser } from '../data/mockUsers'

const PAGE_SIZE = 8

const page = shallowRef(1)
const fullscreen = defineModel<boolean>('fullscreen', { default: false })
const sorting = shallowRef<TableSortItem[]>([])
const rowSelection = shallowRef<Record<string, boolean>>({})
const lastClicked = shallowRef<PlaygroundUser | null>(null)

const columns: TableColumnDef<PlaygroundUser>[] = [
  {
    id: 'name',
    label: 'User',
    icon: 'i-lucide-user',
    filter: 'text',
    filterValue: (row) => row.name,
    sortable: true,
    skeleton: 'name',
  },
  {
    id: 'email',
    label: 'Email',
    icon: 'i-lucide-mail',
    filter: 'text',
    filterValue: (row) => row.email,
    sortable: true,
    skeleton: 'text',
  },
  {
    id: 'team',
    label: 'Team',
    icon: 'i-lucide-users',
    filter: 'text',
    filterValue: (row) => row.team,
    sortable: true,
    skeleton: 'text',
  },
  {
    id: 'role',
    label: 'Role',
    icon: 'i-lucide-briefcase',
    filter: 'text',
    filterValue: (row) => row.role,
    sortable: true,
    skeleton: 'text',
  },
  {
    id: 'status',
    label: 'Status',
    icon: 'i-lucide-badge-check',
    filter: 'text',
    filterValue: (row) => row.status,
    sortable: true,
    skeleton: 'text',
  },
  {
    id: 'score',
    label: 'Score',
    icon: 'i-lucide-gauge',
    filter: 'number',
    filterValue: (row) => row.score,
    sortValue: (row) => row.score,
    sortable: true,
    skeleton: 'number',
  },
]

function sortValue(row: PlaygroundUser, id: string): string | number {
  switch (id) {
    case 'name':
      return row.name
    case 'email':
      return row.email
    case 'team':
      return row.team
    case 'role':
      return row.role
    case 'status':
      return row.status
    case 'score':
      return row.score
    default:
      return ''
  }
}

// Simulated server: sorting and paging happen on a copy of the source rows,
// never mutating the source order and never relying on client-side table work.
const serverRows = computed<PlaygroundUser[]>(() => {
  const sorted = [...mockUsers]

  for (const sort of sorting.value) {
    sorted.sort((left, right) => {
      const a = sortValue(left, sort.id)
      const b = sortValue(right, sort.id)
      const difference =
        typeof a === 'number' && typeof b === 'number'
          ? a - b
          : String(a).localeCompare(String(b))

      return sort.desc ? -difference : difference
    })
  }

  const start = (page.value - 1) * PAGE_SIZE

  return sorted.slice(start, start + PAGE_SIZE)
})

const pagination = computed(() => ({
  page: page.value,
  pageSize: PAGE_SIZE,
  total: mockUsers.length,
}))

const selectedCount = computed(
  () => Object.values(rowSelection.value).filter(Boolean).length,
)

const sourceSignature = computed(() => mockUsers.map((user) => user.key).join(','))

const serverState = computed(() => {
  const order =
    sorting.value.length === 0
      ? 'none'
      : sorting.value
          .map((item) => `${item.id} ${item.desc ? 'desc' : 'asc'}`)
          .join(', ')

  return `sort ${order} · page ${page.value}`
})

function clearSelection(): void {
  rowSelection.value = {}
}
</script>

<template>
  <section
    data-testid="server-demo"
    :data-source-signature="sourceSignature"
    class="space-y-3"
  >
    <div class="flex flex-wrap items-end justify-between gap-2">
      <div class="min-w-0">
        <h2 class="text-sm font-semibold text-highlighted">
          Server Table
        </h2>
        <p class="text-xs text-muted">
          Server-mode sorting and pagination over synthetic directory records,
          with row selection and persisted layout controls.
        </p>
      </div>
      <p
        data-testid="server-state"
        class="text-xs text-muted tabular-nums"
      >
        {{ serverState }}
      </p>
    </div>

    <DataTable
      v-model:fullscreen="fullscreen"
      v-model:page="page"
      v-model:sorting="sorting"
      v-model:row-selection="rowSelection"
      mode="server"
      :columns="columns"
      :rows="serverRows"
      :pagination="pagination"
      :selectable="true"
      :default-pin-left="['name']"
      :default-pin-right="['score']"
      layout-key="vt-playground-server"
      title="Server Table"
      @row-click="(row: PlaygroundUser) => (lastClicked = row)"
    >
      <template #toolbar>
        <div class="flex items-center gap-2">
          <span
            data-testid="selection-count"
            class="text-xs text-muted tabular-nums"
          >
            {{ selectedCount }} selected
          </span>
          <UButton
            data-testid="clear-selection"
            size="xs"
            color="neutral"
            variant="ghost"
            label="Clear"
            :disabled="selectedCount === 0"
            @click="clearSelection"
          />
        </div>
      </template>

      <template #toolbar-end>
        <span
          data-testid="row-click-status"
          class="text-xs text-muted"
        >
          {{ lastClicked ? `Last click: ${lastClicked.name}` : 'No row clicked' }}
        </span>
      </template>
    </DataTable>
  </section>
</template>
