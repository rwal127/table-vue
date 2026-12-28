<script lang="ts">
import type { TablePinSide } from '../../core'

/** The column metadata a header cell renders. */
export interface TableHeaderColumn {
  id: string
  label: string
  icon?: string
  color?: string | null
  iconTitle?: string
  description?: string
  sortable?: boolean
  heat?: 'share' | 'rank'
  placeholder?: boolean
}

export interface TableHeaderCellProps {
  column: TableHeaderColumn
  sorted?: false | 'asc' | 'desc'
  filtered?: boolean
  pinned?: TablePinSide
  fixed?: boolean
  resizing?: boolean
  dragActive?: boolean
  heatChecked?: boolean
  heatDisabled?: boolean
  /** Whether the column menu offers the Filter action. */
  filterable?: boolean
}
</script>

<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import UIcon from '@nuxt/ui/components/Icon.vue'
import USkeleton from '@nuxt/ui/components/Skeleton.vue'
import UTooltip from '@nuxt/ui/components/Tooltip.vue'
import { computed } from 'vue'
import type { DropdownMenuItem } from '@nuxt/ui'
import { useTableI18n } from '../../core'

/**
 * One table header cell: drag handle when movable, icon with optional custom
 * color, sort trigger, an (i) description tooltip, the column menu (sort,
 * filter, pin start/end/unpin, fit width, per-column heat toggle, hide),
 * locked-stripes overlay while a pinned column is under a drag, and the
 * right-edge resize handle.
 */
const props = withDefaults(defineProps<TableHeaderCellProps>(), {
  sorted: false,
  filtered: false,
  pinned: false,
  fixed: false,
  resizing: false,
  dragActive: false,
  heatChecked: false,
  heatDisabled: false,
  filterable: true,
})

const emit = defineEmits<{
  sort: [multi: boolean, desc?: boolean]
  filter: []
  pin: [side: TablePinSide]
  fitWidth: []
  toggleHeat: [checked: boolean]
  hide: []
  dragStart: [event: DragEvent]
  dragEnd: []
  resizeStart: [event: PointerEvent]
  menuCloseAutoFocus: [event: Event]
}>()

const { t } = useTableI18n()

const movable = computed(() => props.pinned === false)

const headerClass = computed(() => [
  'group/header @container/header relative flex items-center gap-1 rounded px-1 py-1 select-none',
  props.fixed ? 'min-w-0 [contain:inline-size]' : '',
  // Heat columns centre their header over the cells; the rest read from the
  // start, like their values.
  props.column.heat ? 'justify-center' : 'justify-start',
  movable.value
    ? 'cursor-grab active:cursor-grabbing'
    : props.dragActive
      ? 'cursor-not-allowed'
      : '',
])

const labelTextClass = computed(() => {
  if (!props.fixed) {
    return undefined
  }

  return props.column.heat
    ? 'min-w-0 line-clamp-2 [overflow-wrap:break-word]'
    : 'min-w-0 truncate'
})

const handleClass = computed(() => [
  'absolute inset-y-0 right-0 z-[2] w-2 cursor-col-resize touch-none select-none',
  'after:absolute after:inset-y-1.5 after:right-0 after:w-0.5 after:rounded-full after:transition-colors',
  props.resizing
    ? 'after:bg-primary'
    : 'after:bg-transparent hover:after:bg-primary/60',
])

const descriptionText = computed(() => {
  const description = props.column.description

  if (!description) {
    return null
  }

  return props.column.heat === 'rank'
    ? `${description} ${t('rankHelp')}`
    : description
})

const menuItems = computed<DropdownMenuItem[][]>(() => {
  const column = props.column
  const filterItem: DropdownMenuItem = {
    label: t('filter'),
    icon: 'i-heroicons-funnel',
    onSelect: () => emit('filter'),
  }
  const sortItems: DropdownMenuItem[] = column.sortable
    ? [
        {
          label: t('sortAsc'),
          icon: 'i-heroicons-arrow-up',
          onSelect: () => emit('sort', false, false),
        },
        {
          label: t('sortDesc'),
          icon: 'i-heroicons-arrow-down',
          onSelect: () => emit('sort', false, true),
        },
      ]
    : []
  const firstGroup: DropdownMenuItem[] = [
    ...sortItems,
    ...(props.filterable ? [filterItem] : []),
  ]

  return [
    ...(firstGroup.length > 0 ? [firstGroup] : []),
    [
      props.pinned === 'left'
        ? {
            label: t('unpin'),
            icon: 'i-lucide-pin-off',
            onSelect: () => emit('pin', false),
          }
        : {
            label: t('pinStart'),
            icon: 'i-lucide-pin',
            onSelect: () => emit('pin', 'left'),
          },
      props.pinned === 'right'
        ? {
            label: t('unpin'),
            icon: 'i-lucide-pin-off',
            onSelect: () => emit('pin', false),
          }
        : {
            label: t('pinEnd'),
            icon: 'i-lucide-pin',
            onSelect: () => emit('pin', 'right'),
          },
    ],
    [
      ...(props.fixed
        ? [
            {
              label: t('fitWidth'),
              icon: 'i-lucide-move-horizontal',
              onSelect: () => emit('fitWidth'),
            },
          ]
        : []),
      ...(column.heat === undefined
        ? []
        : [
            {
              label: t('columnHeat'),
              icon: 'i-lucide-paint-bucket',
              type: 'checkbox' as const,
              checked: props.heatChecked,
              disabled: props.heatDisabled,
              onUpdateChecked: (checked: boolean) =>
                emit('toggleHeat', checked),
            },
          ]),
      {
        label: t('hide'),
        icon: 'i-heroicons-eye-slash',
        onSelect: () => emit('hide'),
      },
    ],
  ]
})

function onSortClick(event: MouseEvent): void {
  if (!props.column.sortable) {
    return
  }

  emit(
    'sort',
    event.shiftKey || event.altKey || event.ctrlKey || event.metaKey,
  )
}

function onDragStart(event: DragEvent): void {
  if (!movable.value) {
    event.preventDefault()
    return
  }

  emit('dragStart', event)
}

function onResizeStart(event: PointerEvent): void {
  emit('resizeStart', event)
}

function onMenuCloseAutoFocus(event: Event): void {
  emit('menuCloseAutoFocus', event)
}
</script>

<template>
  <div
    v-if="column.placeholder"
    class="flex justify-center px-1 py-1"
  >
    <USkeleton class="h-4 w-20" />
  </div>
  <template v-else>
    <div
      :class="headerClass"
      :draggable="movable ? 'true' : undefined"
      @dragstart="onDragStart"
      @dragend="emit('dragEnd')"
    >
      <span
        v-if="movable"
        class="inline-flex shrink-0 text-dimmed opacity-50 transition-opacity group-hover/header:opacity-100"
        :class="fixed ? '@max-[7rem]/header:hidden' : ''"
        :title="t('dragHint')"
      >
        <UIcon
          name="i-lucide-grip-vertical"
          class="size-3.5"
        />
      </span>

      <component
        :is="column.sortable ? 'button' : 'span'"
        :type="column.sortable ? 'button' : undefined"
        :class="[
          'inline-flex items-center gap-1 font-medium',
          column.sortable
            ? 'cursor-pointer justify-center text-start'
            : '',
          fixed ? 'min-w-0' : '',
        ]"
        @click="onSortClick"
      >
        <UIcon
          v-if="column.icon"
          :name="column.icon"
          :class="[
            'size-4 shrink-0',
            column.color ? '' : 'text-muted',
            fixed ? '@max-[7rem]/header:hidden' : '',
          ]"
          :style="column.color ? { color: column.color } : undefined"
          :title="column.iconTitle || undefined"
          :aria-label="column.iconTitle || undefined"
          :aria-hidden="column.iconTitle ? undefined : 'true'"
        />
        <span
          :class="labelTextClass"
          :title="fixed ? column.label : undefined"
        >{{ column.label }}</span>
        <UIcon
          v-if="filtered"
          name="i-heroicons-funnel"
          class="size-3.5 shrink-0 text-primary"
          aria-hidden="true"
        />
        <UIcon
          v-if="sorted"
          :name="
            sorted === 'asc'
              ? 'i-heroicons-arrow-up'
              : 'i-heroicons-arrow-down'
          "
          class="size-3.5 shrink-0 text-highlighted"
        />
      </component>

      <!-- What the column counts, on hover (or focus) of an (i) beside the
           name — outside the sort button, so reading it never sorts. -->
      <UTooltip
        v-if="descriptionText"
        :text="descriptionText"
        :delay-duration="150"
        :content="{ side: 'top', sideOffset: 6 }"
        :ui="{
          content: 'z-50 h-auto max-w-72 items-start py-1.5',
          text: 'overflow-visible whitespace-normal leading-snug',
        }"
      >
        <span
          class="inline-flex shrink-0 cursor-help rounded-full text-dimmed transition-colors hover:text-default focus-visible:text-default focus-visible:outline-2 focus-visible:outline-primary"
          :class="fixed ? '@max-[7rem]/header:hidden' : ''"
          tabindex="0"
          role="img"
          :aria-label="descriptionText"
          draggable="false"
          @dragstart.prevent
        >
          <UIcon
            name="i-lucide-info"
            class="size-3.5"
          />
        </span>
      </UTooltip>

      <UDropdownMenu
        :items="menuItems"
        :content="{ align: 'start', onCloseAutoFocus: onMenuCloseAutoFocus }"
        :ui="{ content: 'z-50' }"
      >
        <UButton
          size="xs"
          color="neutral"
          variant="ghost"
          icon="i-heroicons-chevron-down"
          class="shrink-0 p-0.5 text-dimmed"
          :aria-label="t('columnMenu')"
        />
      </UDropdownMenu>

      <!-- While a column is dragged, a pinned one shows it won't move. -->
      <div
        v-if="dragActive && !movable"
        class="locked-stripes pointer-events-none absolute inset-0 flex items-center justify-center gap-1 text-xs text-muted transition-opacity duration-150"
        aria-hidden="true"
      >
        <UIcon
          name="i-heroicons-lock-closed"
          class="size-3"
        />
        {{ t('fixed') }}
      </div>
    </div>

    <!-- The column's right edge, as in a spreadsheet: drag to resize,
         double-click to fit the content. Outside the draggable header, so
         grabbing it never starts moving the column. -->
    <div
      :class="handleClass"
      data-resize-handle=""
      aria-hidden="true"
      :title="t('resizeHint')"
      @pointerdown="onResizeStart"
      @dblclick="emit('fitWidth')"
    />
  </template>
</template>
