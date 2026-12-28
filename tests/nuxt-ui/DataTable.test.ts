/* eslint-disable vue/one-component-per-file */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  defineComponent,
  h,
  nextTick,
  ref,
  type DefineComponent,
  type VNode,
} from 'vue'
import {
  mount,
  type DOMWrapper,
  type MountingOptions,
  type VueWrapper,
} from '@vue/test-utils'
import type {
  StorageLike,
  TableColumnDef,
  TableRowBase,
  TableSortItem,
} from '../../src/core'
import DataTable from '../../src/nuxt-ui/components/DataTable.vue'
import type { DataTableProps } from '../../src/nuxt-ui/components/DataTable.vue'
import InPageFullscreen from '../../src/nuxt-ui/components/InPageFullscreen.vue'
import TableHeaderCell from '../../src/nuxt-ui/components/TableHeaderCell.vue'

interface MenuItemStub {
  label?: string
  icon?: string
  type?: string
  checked?: boolean
  disabled?: boolean
  onSelect?: (event: Event) => void
  onUpdateChecked?: (checked: boolean) => void
}

interface MockRow {
  key?: string
  isTotal?: boolean
  name?: string
  group?: string
  score?: number
  share?: number
}

interface MockColumn {
  id: string
  header?: unknown
  cell?: (context: unknown) => unknown
  accessorFn?: (row: unknown) => unknown
  meta?: {
    class?: {
      th?: unknown
      td?: unknown
    }
    style?: {
      th?: unknown
      td?: unknown
    }
  }
}

function resolveMeta(value: unknown, context: unknown): unknown {
  return typeof value === 'function'
    ? (value as (argument: unknown) => unknown)(context)
    : value
}

function renderNode(
  tag: string,
  attrs: Record<string, unknown>,
  content: unknown,
): VNode {
  if (Array.isArray(content)) {
    return h(tag, attrs, content as VNode[])
  }

  if (content === null || content === undefined || typeof content === 'boolean') {
    return h(tag, attrs)
  }

  if (typeof content === 'string' || typeof content === 'number') {
    return h(tag, attrs, String(content))
  }

  return h(tag, attrs, [content as VNode])
}

vi.mock('@nuxt/ui/components/Button.vue', () => ({
  default: defineComponent({
    name: 'UButton',
    inheritAttrs: false,
    props: {
      label: { type: String, default: undefined },
      icon: { type: String, default: undefined },
      trailingIcon: { type: String, default: undefined },
      color: { type: String, default: undefined },
      variant: { type: String, default: undefined },
      size: { type: String, default: undefined },
      square: { type: Boolean, default: false },
    },
    setup(props, { attrs, slots }) {
      return () =>
        h(
          'button',
          {
            type: 'button',
            ...attrs,
            'data-variant': props.variant,
            'data-icon': props.icon,
          },
          slots.default?.() ?? props.label,
        )
    },
  }),
}))

vi.mock('@nuxt/ui/components/DropdownMenu.vue', () => ({
  default: defineComponent({
    name: 'UDropdownMenu',
    inheritAttrs: false,
    props: {
      items: { type: Array, default: () => [] },
      content: { type: Object, default: undefined },
    },
    setup(props, { slots }) {
      return () => {
        const groups = (props.items as MenuItemStub[][] | undefined) ?? []
        const items = groups.flat().filter((item): item is MenuItemStub => Boolean(item))
        const content = props.content as
          | { onCloseAutoFocus?: (event: Event) => void }
          | undefined

        return h('div', { class: 'menu' }, [
          slots.default?.(),
          ...items.map((item) => {
            if (item.type === 'checkbox') {
              return h('label', { class: 'menu-checkbox' }, [
                h('input', {
                  type: 'checkbox',
                  checked: Boolean(item.checked),
                  disabled: Boolean(item.disabled),
                  onChange: (event: Event) => {
                    item.onUpdateChecked?.(
                      (event.target as HTMLInputElement).checked,
                    )
                  },
                }),
                item.label ?? '',
              ])
            }

            return h(
              'button',
              {
                type: 'button',
                class: 'menu-item',
                disabled: Boolean(item.disabled),
                onClick: (event: MouseEvent) => {
                  item.onSelect?.(event)

                  if (content?.onCloseAutoFocus && !event.defaultPrevented) {
                    content.onCloseAutoFocus(new Event('closeAutoFocus'))
                  }
                },
              },
              item.label ?? '',
            )
          }),
        ])
      }
    },
  }),
}))

vi.mock('@nuxt/ui/components/Icon.vue', () => ({
  default: defineComponent({
    name: 'UIcon',
    inheritAttrs: false,
    props: { name: { type: String, default: '' } },
    setup(props, { attrs }) {
      return () => h('span', { ...attrs, 'data-icon': props.name })
    },
  }),
}))

vi.mock('@nuxt/ui/components/Skeleton.vue', () => ({
  default: defineComponent({
    name: 'USkeleton',
    inheritAttrs: false,
    setup(_, { attrs }) {
      return () =>
        h('div', { ...attrs, class: ['skeleton', attrs.class] })
    },
  }),
}))

vi.mock('@nuxt/ui/components/Tooltip.vue', () => ({
  default: defineComponent({
    name: 'UTooltip',
    inheritAttrs: false,
    props: {
      text: { type: String, default: undefined },
      delayDuration: { type: Number, default: 0 },
      content: { type: Object, default: undefined },
      ui: { type: Object, default: undefined },
    },
    setup(props, { slots }) {
      return () =>
        h(
          'span',
          { class: 'tooltip', 'data-tooltip-text': props.text },
          slots.default?.(),
        )
    },
  }),
}))

vi.mock('@nuxt/ui/components/Input.vue', () => ({
  default: defineComponent({
    name: 'UInput',
    inheritAttrs: false,
    props: {
      modelValue: { type: [String, Number], default: '' },
      placeholder: { type: String, default: undefined },
      type: { type: String, default: 'text' },
      size: { type: String, default: undefined },
      autofocus: { type: Boolean, default: false },
    },
    emits: ['update:modelValue'],
    setup(props, { attrs, emit }) {
      return () =>
        h('input', {
          ...attrs,
          type: props.type,
          value: props.modelValue,
          placeholder: props.placeholder,
          onInput: (event: Event) =>
            emit(
              'update:modelValue',
              (event.target as HTMLInputElement).value,
            ),
        })
    },
  }),
}))

vi.mock('@nuxt/ui/components/Popover.vue', () => ({
  default: defineComponent({
    name: 'UPopover',
    inheritAttrs: false,
    props: {
      open: { type: Boolean, default: false },
      content: { type: Object, default: undefined },
    },
    emits: ['update:open'],
    setup(props, { slots }) {
      return () =>
        h('div', { class: 'popover' }, [
          h('div', { class: 'popover-trigger' }, slots.default?.()),
          props.open
            ? h('div', { class: 'popover-content' }, slots.content?.())
            : null,
        ])
    },
  }),
}))

vi.mock('@nuxt/ui/components/Switch.vue', () => ({
  default: defineComponent({
    name: 'USwitch',
    inheritAttrs: false,
    props: {
      modelValue: { type: Boolean, default: false },
      label: { type: String, default: undefined },
      size: { type: String, default: undefined },
      ui: { type: Object, default: undefined },
    },
    emits: ['update:modelValue'],
    setup(props, { attrs, emit }) {
      return () =>
        h(
          'button',
          {
            ...attrs,
            type: 'button',
            role: 'switch',
            'aria-checked': String(props.modelValue),
            onClick: () => emit('update:modelValue', !props.modelValue),
          },
          props.label,
        )
    },
  }),
}))

vi.mock('@nuxt/ui/components/Kbd.vue', () => ({
  default: defineComponent({
    name: 'UKbd',
    props: { value: { type: String, default: '' } },
    setup(props) {
      return () => h('kbd', props.value)
    },
  }),
}))

vi.mock('@nuxt/ui/components/Pagination.vue', () => ({
  default: defineComponent({
    name: 'UPagination',
    inheritAttrs: false,
    props: {
      page: { type: Number, required: true },
      itemsPerPage: { type: Number, required: true },
      total: { type: Number, required: true },
      size: { type: String, default: undefined },
    },
    emits: ['update:page'],
    setup(props, { emit }) {
      return () => {
        const pageCount = Math.max(
          1,
          Math.ceil(props.total / Math.max(1, props.itemsPerPage)),
        )

        return h('div', { class: 'pagination' }, [
          h(
            'button',
            {
              type: 'button',
              class: 'prev-page',
              disabled: props.page <= 1,
              onClick: () => emit('update:page', props.page - 1),
            },
            'Previous page',
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'next-page',
              disabled: props.page >= pageCount,
              onClick: () =>
                emit('update:page', Math.min(pageCount, props.page + 1)),
            },
            `Page ${props.page}`,
          ),
        ])
      }
    },
  }),
}))

vi.mock('@nuxt/ui/components/Checkbox.vue', () => ({
  default: defineComponent({
    name: 'UCheckbox',
    inheritAttrs: false,
    props: {
      modelValue: { type: [Boolean, String], default: false },
      disabled: { type: Boolean, default: false },
      label: { type: String, default: undefined },
      color: { type: String, default: undefined },
      size: { type: String, default: undefined },
      ui: { type: Object, default: undefined },
    },
    emits: ['update:modelValue', 'change'],
    setup(props, { attrs, emit }) {
      return () =>
        h('input', {
          ...attrs,
          type: 'checkbox',
          checked: props.modelValue === true,
          disabled: props.disabled,
          'data-indeterminate':
            props.modelValue === 'indeterminate' ? 'true' : undefined,
          onChange: (event: Event) => {
            emit(
              'update:modelValue',
              (event.target as HTMLInputElement).checked,
            )
          },
        })
    },
  }),
}))

type SelectHandler = (
  event: MouseEvent,
  row: { original: MockRow; id: string; index: number },
) => void

vi.mock('@nuxt/ui/components/Table.vue', () => ({
  default: defineComponent({
    name: 'UTable',
    inheritAttrs: false,
    props: {
      data: { type: Array, default: () => [] },
      columns: { type: Array, default: () => [] },
      getRowId: { type: Function, default: undefined },
      rowPinning: { type: Object, default: () => ({ top: [], bottom: [] }) },
      columnPinning: {
        type: Object,
        default: () => ({ left: [], right: [] }),
      },
      columnOrder: { type: Array, default: () => [] },
      columnVisibility: { type: Object, default: () => ({}) },
      columnSizing: { type: Object, default: () => ({}) },
      sorting: { type: Array, default: () => [] },
      sortingOptions: { type: Object, default: () => ({}) },
      rowSelection: { type: Object, default: () => ({}) },
      empty: { type: String, default: undefined },
      sticky: { type: [Boolean, String], default: false },
      ui: { type: Object, default: () => ({}) },
      onSelect: { type: Function, default: undefined },
    },
    setup(props, { attrs, slots }) {
      function rowId(row: MockRow, index: number): string {
        if (row.key !== undefined) {
          return row.key
        }

        const getRowId = props.getRowId as
          | ((row: MockRow, index: number) => string)
          | undefined

        return getRowId ? getRowId(row, index) : String(index)
      }

      return () => {
        const columns = (props.columns ?? []) as MockColumn[]
        const data = (props.data ?? []) as MockRow[]
        const pinning = (props.columnPinning ?? { left: [], right: [] }) as {
          left?: string[]
          right?: string[]
        }
        const rowPinning = (props.rowPinning ?? { top: [], bottom: [] }) as {
          top?: string[]
          bottom?: string[]
        }
        const visibility = (props.columnVisibility ?? {}) as Record<
          string,
          boolean
        >
        const rowSelection = (props.rowSelection ?? {}) as Record<
          string,
          boolean
        >
        const columnOrder = (props.columnOrder ?? []) as string[]
        const byId = new Map(columns.map((column) => [column.id, column]))
        const leftIds = pinning.left ?? []
        const rightIds = pinning.right ?? []
        const pinnedIds = new Set([...leftIds, ...rightIds])
        const ordered = [...columns].sort((left, right) => {
          const leftIndex = columnOrder.indexOf(left.id)
          const rightIndex = columnOrder.indexOf(right.id)

          if (leftIndex === -1 && rightIndex === -1) {
            return columns.indexOf(left) - columns.indexOf(right)
          }

          if (leftIndex === -1) {
            return 1
          }

          if (rightIndex === -1) {
            return -1
          }

          return leftIndex - rightIndex
        })
        const visible = ordered.filter(
          (column) => visibility[column.id] !== false,
        )
        const leftColumns = leftIds
          .map((id) => byId.get(id))
          .filter((column): column is MockColumn =>
            column !== undefined && visibility[column.id] !== false,
          )
        const rightColumns = rightIds
          .map((id) => byId.get(id))
          .filter((column): column is MockColumn =>
            column !== undefined && visibility[column.id] !== false,
          )
        const centerColumns = visible.filter(
          (column) => !pinnedIds.has(column.id),
        )
        const visibleColumns = [
          ...leftColumns,
          ...centerColumns,
          ...rightColumns,
        ]

        function pinSide(columnId: string): false | 'left' | 'right' {
          if (leftIds.includes(columnId)) {
            return 'left'
          }

          if (rightIds.includes(columnId)) {
            return 'right'
          }

          return false
        }

        function headerContent(column: MockColumn): unknown {
          if (typeof column.header === 'function') {
            return (column.header as (context: unknown) => unknown)({
              column: { id: column.id, getIsPinned: () => pinSide(column.id) },
              header: null,
              table: null,
            })
          }

          return column.header
        }

        function cellContent(
          column: MockColumn,
          row: MockRow,
          index: number,
          key: string,
        ): unknown {
          if (typeof column.cell !== 'function') {
            return ''
          }

          return column.cell({
            row: {
              id: key,
              index,
              original: row,
              getIsSelected: () => false,
            },
            column: { id: column.id, getIsPinned: () => pinSide(column.id) },
            getValue: () => column.accessorFn?.(row),
          })
        }

        const headerRow = h(
          'tr',
          { 'data-slot': 'tr' },
          visibleColumns.map((column) => {
            const side = pinSide(column.id)
            const context = {
              column: { id: column.id, getIsPinned: () => side },
            }
            const metaClass = resolveMeta(column.meta?.class?.th, context)
            const metaStyle = resolveMeta(column.meta?.style?.th, context)

            return renderNode(
              'th',
              {
                'data-slot': 'th',
                'data-column-id': column.id,
                'data-pinned': side === false ? undefined : side,
                class: metaClass,
                style: metaStyle,
              },
              headerContent(column),
            )
          }),
        )

        const present = new Set(data.map((row, index) => rowId(row, index)))
        const topIds = (rowPinning.top ?? []).filter((id) => present.has(id))
        const bottomIds = (rowPinning.bottom ?? []).filter((id) =>
          present.has(id),
        )
        const onSelect = props.onSelect as SelectHandler | undefined

        function renderRow(
          row: MockRow,
          index: number,
          position: 'top' | 'bottom' | null,
        ): VNode {
          const key = rowId(row, index)

          return h(
            'tr',
            {
              'data-slot': 'tr',
              'data-row-key': key,
              'data-selected': String(rowSelection[key] === true),
              'data-pinned': position === null ? undefined : position,
              class: 'tr',
              onClick: (event: MouseEvent) => {
                onSelect?.(event, { original: row, id: key, index })
              },
            },
            visibleColumns.map((column) => {
              const side = pinSide(column.id)
              const context = {
                column: { id: column.id, getIsPinned: () => side },
                row: { id: key, index },
              }
              const metaClass = resolveMeta(column.meta?.class?.td, context)
              const metaStyle = resolveMeta(column.meta?.style?.td, context)

              return renderNode(
                'td',
                {
                  'data-slot': 'td',
                  'data-column-id': column.id,
                  'data-pinned': side === false ? undefined : side,
                  class: metaClass,
                  style: metaStyle,
                },
                cellContent(column, row, index, key),
              )
            }),
          )
        }

        const topRows = topIds.map((id) => {
          const index = data.findIndex((row, rowIndex) => rowId(row, rowIndex) === id)
          return renderRow(data[index] as MockRow, index, 'top')
        })
        const centerRows = data
          .map((row, index) => ({ row, index }))
          .filter(
            ({ row, index }) =>
              !topIds.includes(rowId(row, index)) &&
              !bottomIds.includes(rowId(row, index)),
          )
          .map(({ row, index }) => renderRow(row, index, null))
        const bottomRows = bottomIds.map((id) => {
          const index = data.findIndex((row, rowIndex) => rowId(row, rowIndex) === id)
          return renderRow(data[index] as MockRow, index, 'bottom')
        })
        const rows = [...topRows, ...centerRows, ...bottomRows]
        const emptyContent = slots.empty ? slots.empty() : (props.empty ?? '')

        return h(
          'div',
          {
            ...attrs,
            'data-slot': 'root',
            class: ['mock-table', (attrs as { class?: unknown }).class],
          },
          [
            h('table', { 'data-slot': 'base' }, [
              h('thead', { 'data-slot': 'thead' }, [
                headerRow,
                h('tr', { 'data-slot': 'separator' }),
              ]),
              h(
                'tbody',
                { 'data-slot': 'tbody' },
                rows.length > 0
                  ? rows
                  : [
                      h('tr', { 'data-slot': 'tr', 'data-empty': 'true' }, [
                        renderNode(
                          'td',
                          {
                            'data-slot': 'empty',
                            colspan: Math.max(1, visibleColumns.length),
                          },
                          emptyContent,
                        ),
                      ]),
                    ],
              ),
            ]),
          ],
        )
      }
    },
  }),
}))

interface TestRow extends TableRowBase {
  name: string
  group: string
  score: number
  share: number
}

const ROWS: TestRow[] = [
  { key: 'r1', name: 'Alpha', group: 'A', score: 10, share: 50 },
  { key: 'r2', name: 'Beta', group: 'B', score: 30, share: 20 },
  { key: 'r3', name: 'Gamma', group: 'A', score: 20, share: 30 },
]

const TOTAL: TestRow = {
  key: 'total',
  name: 'Total',
  group: '',
  score: 60,
  share: 100,
  isTotal: true,
}

const COLUMNS: TableColumnDef<TestRow>[] = [
  {
    id: 'name',
    label: 'Name',
    filter: 'text',
    filterValue: (row) => row.name,
    sortable: true,
  },
  {
    id: 'group',
    label: 'Group',
    filter: 'text',
    filterValue: (row) => row.group,
    sortable: true,
  },
  {
    id: 'score',
    label: 'Score',
    filter: 'number',
    filterValue: (row) => row.score,
    sortable: true,
  },
]

const wrappers: VueWrapper[] = []

type MountProps = Partial<DataTableProps<TestRow>> & {
  fullscreen?: boolean
  rowSelection?: Record<string, boolean>
  sorting?: TableSortItem[]
  page?: number
}

type MountTableOptions = Omit<MountingOptions<MountProps>, 'props'>

const MountedDataTable = DataTable as unknown as DefineComponent<MountProps>

function mountTable(
  props: MountProps = {},
  options: MountTableOptions = {},
): VueWrapper {
  const wrapper = mount(MountedDataTable, {
    props: {
      columns: COLUMNS,
      rows: ROWS,
      ...props,
    } as MountProps,
    ...options,
  } as unknown as never)

  wrappers.push(wrapper)
  return wrapper
}

function buttonWithText(
  root: VueWrapper | DOMWrapper<Element>,
  text: string,
): DOMWrapper<Element> {
  const button = root
    .findAll('button')
    .find((candidate) => candidate.text().trim() === text)

  if (button === undefined) {
    throw new Error(`Button "${text}" not found`)
  }

  return button
}

function visibleRowKeys(wrapper: VueWrapper): Array<string | undefined> {
  return wrapper
    .findAll('tbody tr[data-row-key]')
    .map((row) => row.attributes('data-row-key'))
}

function headerColumnIds(wrapper: VueWrapper): Array<string | undefined> {
  return wrapper
    .findAll('thead th[data-column-id]')
    .map((cell) => cell.attributes('data-column-id'))
}

function cellText(
  wrapper: VueWrapper,
  rowKey: string,
  columnId: string,
): string {
  return wrapper
    .find(
      `tbody tr[data-row-key="${rowKey}"] td[data-column-id="${columnId}"]`,
    )
    .text()
    .trim()
}

function headerCell(wrapper: VueWrapper, id: string) {
  const cell = wrapper
    .findAllComponents(TableHeaderCell)
    .find(
      (component) =>
        (component.props('column') as { id?: string } | undefined)?.id === id,
    )

  if (cell === undefined) {
    throw new Error(`Header cell "${id}" not found`)
  }

  return cell
}

function menuCheckbox(
  root: VueWrapper | DOMWrapper<Element>,
  label: string,
): DOMWrapper<Element> | undefined {
  const labelNode = root
    .findAll('label')
    .find((candidate) => candidate.text().trim() === label)

  return labelNode?.find('input[type="checkbox"]')
}

function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map<string, string>(Object.entries(initial))
  const getItem = vi.fn((key: string) => items.get(key) ?? null)
  const setItem = vi.fn((key: string, value: string) => {
    items.set(key, value)
  })
  const storage: StorageLike = { getItem, setItem }

  return { storage, items, getItem, setItem }
}

function fakeStorage(values: Record<string, string> = {}): StorageLike {
  return {
    getItem: (key) => values[key] ?? null,
    setItem: (key, value) => {
      values[key] = value
    },
  }
}

afterEach(() => {
  while (wrappers.length > 0) {
    wrappers.pop()?.unmount()
  }
  vi.useRealTimers()
})

describe('DataTable', () => {
  it('renders columns, rows, pinned total, and the toolbar shell', () => {
    const wrapper = mountTable({ total: TOTAL, title: 'Analytics' })

    expect(headerColumnIds(wrapper)).toEqual(['name', 'group', 'score'])
    expect(visibleRowKeys(wrapper)).toEqual(['total', 'r1', 'r2', 'r3'])
    expect(cellText(wrapper, 'r1', 'name')).toBe('Alpha')
    expect(cellText(wrapper, 'total', 'score')).toBe('60')
    expect(wrapper.find('tbody tr[data-pinned="top"]').exists()).toBe(true)
    expect(wrapper.find('tbody tr[data-pinned="top"]').attributes('data-row-key')).toBe(
      'total',
    )
    expect(buttonWithText(wrapper, 'Columns').exists()).toBe(true)
    expect(wrapper.find('button[aria-label="Full screen"]').exists()).toBe(true)
    expect(wrapper.find('div.relative.isolate').classes()).toContain('isolate')
    expect(
      (wrapper.findComponent({ name: 'UTable' }).props('ui') as {
        tbody: string
      }).tbody,
    ).toContain('[&>tr[data-pinned=top]>td]:font-semibold')
  })

  it('sorts client rows locally through UTable and updates the sorting model', async () => {
    const wrapper = mountTable()
    const scoreHeader = headerCell(wrapper, 'score')

    await buttonWithText(scoreHeader, 'Score').trigger('click')
    await nextTick()

    expect(wrapper.emitted('update:sorting')).toEqual([
      [[{ id: 'score', desc: true }]],
    ])
    expect(visibleRowKeys(wrapper)).toEqual(['r2', 'r3', 'r1'])
    expect(
      wrapper.findComponent({ name: 'UTable' }).props('sortingOptions'),
    ).toEqual({ enableSortingRemoval: false, manualSorting: false })

    await buttonWithText(scoreHeader, 'Score').trigger('click')
    await nextTick()

    expect(wrapper.emitted('update:sorting')?.at(-1)).toEqual([
      [{ id: 'score', desc: false }],
    ])
    expect(visibleRowKeys(wrapper)).toEqual(['r1', 'r3', 'r2'])

    const nameHeader = headerCell(wrapper, 'name')
    await buttonWithText(nameHeader, 'Name').trigger('click')
    await nextTick()
    expect(wrapper.emitted('update:sorting')?.at(-1)).toEqual([
      [{ id: 'name', desc: false }],
    ])
    expect(visibleRowKeys(wrapper)).toEqual(['r1', 'r2', 'r3'])
  })

  it('slices client pagination locally while keeping the pinned total row on top', async () => {
    const wrapper = mountTable({
      total: TOTAL,
      pagination: { page: 1, pageSize: 2, total: 5 },
      page: 1,
    })

    expect(visibleRowKeys(wrapper)).toEqual(['total', 'r1', 'r2'])
    expect(wrapper.find('p').text()).toBe('Showing 1–2 of 5')

    await wrapper.find('.next-page').trigger('click')
    await nextTick()

    expect(wrapper.emitted('update:page')).toEqual([[2]])
    expect(visibleRowKeys(wrapper)).toEqual(['total', 'r3'])
    expect(wrapper.find('p').text()).toBe('Showing 3–4 of 5')
    expect(wrapper.find('tbody tr[data-pinned="top"]').attributes('data-row-key')).toBe(
      'total',
    )
  })

  it('follows pagination.page config and reports page changes from a non-default start', async () => {
    const wrapper = mountTable({
      total: TOTAL,
      pagination: { page: 2, pageSize: 2, total: 5 },
    })

    expect(visibleRowKeys(wrapper)).toEqual(['total', 'r3'])

    await wrapper.find('.prev-page').trigger('click')
    await nextTick()

    expect(wrapper.emitted('update:page')).toEqual([[1]])
    expect(visibleRowKeys(wrapper)).toEqual(['total', 'r1', 'r2'])
  })

  it('keeps server rows in received order and emits sort and page changes without slicing', async () => {
    const serverRows: TestRow[] = [ROWS[2], ROWS[0], ROWS[1]] as TestRow[]
    const wrapper = mountTable({
      rows: serverRows,
      mode: 'server',
      pagination: { page: 1, pageSize: 2, total: 100 },
      page: 1,
    })

    expect(visibleRowKeys(wrapper)).toEqual(['r3', 'r1', 'r2'])
    expect(
      wrapper.findComponent({ name: 'UTable' }).props('sortingOptions'),
    ).toEqual({ enableSortingRemoval: false, manualSorting: true })

    const scoreHeader = headerCell(wrapper, 'score')
    await buttonWithText(scoreHeader, 'Score').trigger('click')
    await nextTick()

    expect(wrapper.emitted('update:sorting')).toEqual([
      [[{ id: 'score', desc: true }]],
    ])
    expect(visibleRowKeys(wrapper)).toEqual(['r3', 'r1', 'r2'])

    // The server column menu does not offer client-side filtering.
    expect(
      scoreHeader.findAll('button').some((button) => button.text() === 'Filter'),
    ).toBe(false)

    await wrapper.find('.next-page').trigger('click')
    await nextTick()

    expect(wrapper.emitted('update:page')).toEqual([[2]])
    expect(visibleRowKeys(wrapper)).toEqual(['r3', 'r1', 'r2'])
  })

  it('maps pinned total and client filtering through totalOf', async () => {
    const totalOf = vi.fn((rows: TestRow[], total: TestRow): TestRow => ({
      ...total,
      score: rows.reduce((sum, row) => sum + row.score, 0),
    }))
    const wrapper = mountTable({
      total: TOTAL,
      totalOf,
      pagination: null,
    })

    const groupHeader = headerCell(wrapper, 'group')
    await buttonWithText(groupHeader, 'Filter').trigger('click')
    await nextTick()

    const input = wrapper.find('input[placeholder="Contains"]')
    expect(input.exists()).toBe(true)
    await input.setValue('A')
    await nextTick()

    expect(totalOf).toHaveBeenCalledWith([ROWS[0], ROWS[2]], TOTAL)
    expect(visibleRowKeys(wrapper)).toEqual(['total', 'r1', 'r3'])
    expect(cellText(wrapper, 'total', 'score')).toBe('30')
    expect(wrapper.text()).toContain('Group: «A»')
  })

  it('toggles row selection including a pinned unmovable select column excluding total', async () => {
    const wrapper = mountTable({
      selectable: true,
      total: TOTAL,
    })

    const table = wrapper.findComponent({ name: 'UTable' })
    expect(table.props('columnPinning')).toMatchObject({
      left: ['__select__'],
    })
    expect((table.props('columnOrder') as string[])[0]).toBe('__select__')
    expect(headerColumnIds(wrapper)).toEqual([
      '__select__',
      'name',
      'group',
      'score',
    ])

    const selectHeader = wrapper.find('th[data-column-id="__select__"]')
    expect(selectHeader.classes()).toContain('group/select')
    const selectHeaderWrapper = selectHeader.find('div')
    expect(selectHeaderWrapper.classes()).toEqual(
      expect.arrayContaining(['relative', 'z-[1]']),
    )
    const selectBodyCell = wrapper.find(
      'tbody tr[data-row-key="r1"] td[data-column-id="__select__"]',
    )
    expect(selectBodyCell.classes()).toContain('group/select')
    const selectBodyWrapper = selectBodyCell.find('[data-select-cell]')
    expect(selectBodyWrapper.classes()).toEqual(
      expect.arrayContaining(['relative', 'z-[1]']),
    )
    const checkboxComponents = wrapper.findAllComponents({ name: 'UCheckbox' })
    expect(checkboxComponents.length).toBeGreaterThan(0)
    for (const checkbox of checkboxComponents) {
      const ui = checkbox.props('ui') as { base?: string } | undefined
      expect(ui?.base).toContain('bg-default')
      expect(ui?.base).toContain('ring-inverted/')
    }
    expect(
      (wrapper.findComponent({ name: 'TableToolbar' }).props('columns') as Array<{
        id: string
      }>).map((column) => column.id),
    ).toEqual(['name', 'group', 'score'])

    const headerCheckbox = wrapper.find('input[aria-label="Select all"]')
    const rowCheckboxes = wrapper.findAll('input[aria-label="Select row"]')
    expect(headerCheckbox.exists()).toBe(true)
    expect(rowCheckboxes).toHaveLength(3)
    expect(
      wrapper.find('tbody tr[data-row-key="total"] input[type="checkbox"]').exists(),
    ).toBe(false)

    await headerCheckbox.setValue(true)
    await nextTick()

    expect(wrapper.emitted('update:rowSelection')?.at(-1)).toEqual([
      { r1: true, r2: true, r3: true },
    ])
    expect(
      wrapper.findAll('input[aria-label="Select row"]').map(
        (checkbox) => (checkbox.element as HTMLInputElement).checked,
      ),
    ).toEqual([true, true, true])
    expect(headerCheckbox.attributes('data-indeterminate')).toBeUndefined()
    expect((headerCheckbox.element as HTMLInputElement).checked).toBe(true)

    await wrapper
      .find('tbody tr[data-row-key="r2"] input[aria-label="Select row"]')
      .setValue(false)
    await nextTick()

    expect(wrapper.emitted('update:rowSelection')?.at(-1)).toEqual([
      { r1: true, r3: true },
    ])
    expect(headerCheckbox.attributes('data-indeterminate')).toBe('true')

    await headerCheckbox.setValue(true)
    await nextTick()
    expect(wrapper.emitted('update:rowSelection')?.at(-1)).toEqual([
      { r1: true, r2: true, r3: true },
    ])

    await headerCheckbox.setValue(false)
    await nextTick()
    expect(wrapper.emitted('update:rowSelection')?.at(-1)).toEqual([{}])
  })

  it('keeps both selections when two row checkboxes are clicked in the same tick', async () => {
    const selection = ref<Record<string, boolean>>({})
    const Host = defineComponent({
      name: 'SelectionHost',
      setup() {
        return () =>
          h(
            MountedDataTable,
            {
              columns: COLUMNS,
              rows: ROWS,
              selectable: true,
              rowSelection: selection.value,
              'onUpdate:rowSelection': (
                next: Record<string, boolean>,
              ) => {
                selection.value = { ...next }
              },
            },
            {
              toolbar: () =>
                h(
                  'span',
                  { 'data-testid': 'selection-count' },
                  `${Object.values(selection.value).filter(Boolean).length} selected`,
                ),
            },
          )
      },
    })
    const wrapper = mount(Host)
    wrappers.push(wrapper)

    const checkboxes = wrapper.findAll('input[aria-label="Select row"]')
    const first = checkboxes[0]?.element as HTMLInputElement
    const second = checkboxes[1]?.element as HTMLInputElement

    first.checked = true
    first.dispatchEvent(new Event('change'))
    second.checked = true
    second.dispatchEvent(new Event('change'))
    await nextTick()

    expect(selection.value).toEqual({ r1: true, r2: true })
    expect(wrapper.find('[data-testid="selection-count"]').text()).toBe(
      '2 selected',
    )
  })

  it('marks selected rows and tints pinned and unpinned cells alike', async () => {
    const wrapper = mountTable({
      selectable: true,
      defaultPinLeft: ['name'],
      defaultPinRight: ['score'],
    })
    const row = wrapper.find('tbody tr[data-row-key="r1"]')

    expect(row.attributes('data-selected')).toBe('false')

    await row.find('input[aria-label="Select row"]').setValue(true)
    await nextTick()

    const selectedRow = wrapper.find('tbody tr[data-row-key="r1"]')
    expect(selectedRow.attributes('data-selected')).toBe('true')
    expect(
      wrapper.findComponent({ name: 'UTable' }).props('rowSelection'),
    ).toEqual({ r1: true })

    const tint = 'color-mix(in oklab, var(--ui-primary) 10%, var(--ui-bg))'
    const table = wrapper.findComponent({ name: 'UTable' })
    const columns = table.props('columns') as MockColumn[]
    const styleFor = (
      columnId: string,
      rowId: string,
    ): Record<string, unknown> => {
      const style = columns.find((column) => column.id === columnId)?.meta
        ?.style?.td

      return typeof style === 'function'
        ? (style as (context: unknown) => Record<string, unknown>)({
            column: { id: columnId },
            row: { id: rowId, index: 0 },
          })
        : {}
    }
    const selectCell = selectedRow.find('td[data-column-id="__select__"]')
    const nameCell = selectedRow.find('td[data-column-id="name"]')
    const scoreCell = selectedRow.find('td[data-column-id="score"]')
    const groupCell = selectedRow.find('td[data-column-id="group"]')

    for (const id of ['__select__', 'name', 'score']) {
      expect(styleFor(id, 'r1')).toMatchObject({ backgroundColor: tint })
      expect(styleFor(id, 'r2')).toMatchObject({
        backgroundColor: 'var(--ui-bg)',
      })
    }

    for (const cell of [selectCell, nameCell, scoreCell]) {
      expect(cell.classes()).not.toContain('bg-default')
    }

    expect(groupCell.classes()).toContain('bg-primary/10')

    const unselectedRow = wrapper.find('tbody tr[data-row-key="r2"]')
    expect(unselectedRow.attributes('data-selected')).toBe('false')
    expect(
      unselectedRow.find('td[data-column-id="name"]').classes(),
    ).not.toContain('bg-default')
    expect(
      unselectedRow.find('td[data-column-id="group"]').classes(),
    ).not.toContain('bg-primary/10')
  })

  it('does not emit row-click when selection cell padding is clicked', async () => {
    const wrapper = mountTable({
      selectable: true,
      total: TOTAL,
    })

    await wrapper
      .find('tbody tr[data-row-key="r1"] [data-select-cell]')
      .trigger('click')

    expect(wrapper.emitted('rowClick')).toBeUndefined()
  })

  it('pins, hides, persists, restores, and resets the layout through storage', async () => {
    const { storage, items } = memoryStorage()
    const wrapper = mountTable({
      layoutKey: 'test-layout',
      storage,
      defaultPinLeft: ['name'],
    })
    const table = wrapper.findComponent({ name: 'UTable' })

    expect(table.props('columnPinning')).toEqual({
      left: ['name'],
      right: [],
    })

    await buttonWithText(headerCell(wrapper, 'score'), 'Pin to start').trigger(
      'click',
    )
    await nextTick()
    expect(table.props('columnPinning')).toEqual({
      left: ['name', 'score'],
      right: [],
    })
    expect(JSON.parse(items.get('test-layout') ?? '{}').left).toEqual([
      'name',
      'score',
    ])

    await menuCheckbox(wrapper, 'Group')?.setValue(false)
    await nextTick()
    expect(table.props('columnVisibility')).toEqual({ group: false })
    expect(headerColumnIds(wrapper)).toEqual(['name', 'score'])
    expect(JSON.parse(items.get('test-layout') ?? '{}').hidden).toEqual([
      'group',
    ])

    const stored = items.get('test-layout') ?? ''
    const restored = mountTable({
      layoutKey: 'test-layout',
      storage: fakeStorage({ 'test-layout': stored }),
      defaultPinLeft: ['name'],
    })
    const restoredTable = restored.findComponent({ name: 'UTable' })
    expect(restoredTable.props('columnPinning')).toEqual({
      left: ['name', 'score'],
      right: [],
    })
    expect(restoredTable.props('columnVisibility')).toEqual({ group: false })

    await buttonWithText(restored, 'Reset layout').trigger('click')
    await nextTick()
    expect(restoredTable.props('columnPinning')).toEqual({
      left: ['name'],
      right: [],
    })
    expect(restoredTable.props('columnVisibility')).toEqual({})
  })

  it('toggles heatmap state globally, per column, and per tone', async () => {
    const { storage, items } = memoryStorage()
    const heatColumns: TableColumnDef<TestRow>[] = [
      {
        id: 'name',
        label: 'Name',
        filter: 'text',
        filterValue: (row) => row.name,
      },
      {
        id: 'score',
        label: 'Score',
        filter: 'number',
        filterValue: (row) => row.score,
        sortable: true,
        heat: 'share',
        skeleton: 'tile',
        cell: (row, context) =>
          h('span', {
            class: 'heat-cell',
            'data-heat': String(context.heat),
            'data-hidden': [...context.hiddenTones].join(','),
          }, String(row.score)),
      },
      {
        id: 'share',
        label: 'Share',
        filter: 'percent',
        filterValue: (row) => row.share,
        heat: 'rank',
        skeleton: 'tile',
        cell: (row, context) =>
          h('span', {
            class: 'heat-cell',
            'data-heat': String(context.heat),
            'data-hidden': [...context.hiddenTones].join(','),
          }, String(row.share)),
      },
    ]
    const wrapper = mountTable({
      columns: heatColumns,
      total: TOTAL,
      layoutKey: 'heat-layout',
      storage,
    })

    const legend = wrapper.find('[role="group"]')
    expect(legend.exists()).toBe(true)
    expect(
      wrapper
        .find('tbody tr[data-row-key="r1"] td[data-column-id="score"] .heat-cell')
        .attributes('data-heat'),
    ).toBe('true')

    await menuCheckbox(headerCell(wrapper, 'score'), 'Heat map')?.setValue(false)
    await nextTick()

    const heatCell = (columnId: string) =>
      wrapper.find(
        `tbody tr[data-row-key="r1"] td[data-column-id="${columnId}"] .heat-cell`,
      )

    expect(heatCell('score').attributes('data-heat')).toBe('false')
    expect(heatCell('share').attributes('data-heat')).toBe('true')
    expect(JSON.parse(items.get('heat-layout') ?? '{}').heatOff).toEqual([
      'score',
    ])

    await wrapper.find('[role="switch"]').trigger('click')
    await nextTick()
    expect(heatCell('share').attributes('data-heat')).toBe('false')
    expect(JSON.parse(items.get('heat-layout') ?? '{}').heat).toBe(false)

    await wrapper.find('[role="switch"]').trigger('click')
    await nextTick()
    expect(heatCell('share').attributes('data-heat')).toBe('true')
    expect(heatCell('score').attributes('data-heat')).toBe('false')

    const tone = legend.findAll('[aria-pressed]')[1]
    await tone?.trigger('click')
    await nextTick()
    expect(heatCell('share').attributes('data-hidden')).toBe('2')
    expect(tone?.attributes('aria-pressed')).toBe('false')
    expect(JSON.parse(items.get('heat-layout') ?? '{}').hiddenTones).toEqual([2])
  })

  it('renders CLS-free skeletons when not ready and while numeric or tile cells load', async () => {
    const blankRow = vi.fn((key: string): TestRow => ({
      key,
      name: '',
      group: '',
      score: 0,
      share: 0,
    }))
    const skeletonColumns: TableColumnDef<TestRow>[] = [
      { id: 'name', label: 'Name', skeleton: 'name', filterValue: (row) => row.name },
      { id: 'group', label: 'Group', skeleton: 'text', filterValue: (row) => row.group },
      { id: 'score', label: 'Score', skeleton: 'number', filterValue: (row) => row.score },
      { id: 'share', label: 'Share', skeleton: 'tile', heat: 'share', filterValue: (row) => row.share },
      { id: 'extra', label: 'Extra', skeleton: 'custom', filterValue: (row) => row.name },
    ]

    const waiting = mountTable({
      columns: skeletonColumns,
      ready: false,
      placeholderRows: 3,
      blankRow,
    })

    expect(blankRow).toHaveBeenCalledTimes(3)
    expect(blankRow).toHaveBeenCalledWith('placeholder:0')
    expect(waiting.findAll('.skeleton')).toHaveLength(15)
    expect(waiting.find('[aria-busy="true"]').exists()).toBe(true)
    expect(waiting.find('.skeleton').classes()).toContain('bg-accented/70')
    expect(visibleRowKeys(waiting)).toEqual([
      'placeholder:0',
      'placeholder:1',
      'placeholder:2',
    ])

    const loading = mountTable({
      columns: skeletonColumns,
      rows: ROWS.slice(0, 2),
      loading: true,
    })

    expect(loading.find('[aria-busy="true"]').exists()).toBe(true)
    expect(loading.findAll('.skeleton')).toHaveLength(4)
    expect(cellText(loading, 'r1', 'name')).toBe('Alpha')
    expect(cellText(loading, 'r1', 'group')).toBe('A')
    expect(cellText(loading, 'r1', 'score')).toBe('')
    expect(cellText(loading, 'r1', 'share')).toBe('')
    expect(cellText(loading, 'r1', 'extra')).toBe('Alpha')
  })

  it('toggles in-page fullscreen and exposes fullscreen slots', async () => {
    const wrapper = mountTable(
      { title: 'Analytics', total: TOTAL },
      {
        slots: {
          'fullscreen-start': '<span data-test="fs-start">Start</span>',
          'fullscreen-center': '<span data-test="fs-center">Center</span>',
        },
      },
    )

    expect(wrapper.findComponent(InPageFullscreen).props('open')).toBe(false)
    expect(wrapper.find('[data-test="fs-start"]').exists()).toBe(false)

    await wrapper.find('button[aria-label="Full screen"]').trigger('click')
    await nextTick()

    expect(wrapper.emitted('update:fullscreen')).toEqual([[true]])
    expect(wrapper.findComponent(InPageFullscreen).props('open')).toBe(true)
    expect(wrapper.find('.fixed').exists()).toBe(true)
    expect(wrapper.find('[data-test="fs-start"]').text()).toBe('Start')
    expect(wrapper.find('[data-test="fs-center"]').text()).toBe('Center')

    await wrapper.find('button[aria-label="Exit full screen"]').trigger('click')
    await nextTick()

    expect(wrapper.emitted('update:fullscreen')?.at(-1)).toEqual([false])
    expect(wrapper.findComponent(InPageFullscreen).props('open')).toBe(false)
    expect(wrapper.find('.fixed').exists()).toBe(false)
  })

  it('emits row-click for data rows and ignores interactive or total-row clicks', async () => {
    const actionColumns: TableColumnDef<TestRow>[] = [
      ...COLUMNS,
      {
        id: 'action',
        label: 'Action',
        cell: () => h('button', { class: 'row-action', type: 'button' }, 'Open'),
      },
    ]
    const wrapper = mountTable({
      columns: actionColumns,
      total: TOTAL,
      selectable: true,
    })

    await wrapper.find('tbody tr[data-row-key="r1"]').trigger('click')
    expect(wrapper.emitted('rowClick')).toHaveLength(1)
    expect(wrapper.emitted('rowClick')?.[0]?.[0]).toEqual(ROWS[0])
    expect(wrapper.emitted('rowClick')?.[0]?.[1]).toBeInstanceOf(MouseEvent)

    await wrapper
      .find('tbody tr[data-row-key="r1"] .row-action')
      .trigger('click')
    expect(wrapper.emitted('rowClick')).toHaveLength(1)

    await wrapper
      .find('tbody tr[data-row-key="r1"] input[aria-label="Select row"]')
      .trigger('click')
    expect(wrapper.emitted('rowClick')).toHaveLength(1)

    await wrapper.find('tbody tr[data-row-key="total"]').trigger('click')
    expect(wrapper.emitted('rowClick')).toHaveLength(1)
  })

  it('renders custom cell, toolbar, empty, panel, and toolbar-end slots', async () => {
    const wrapper = mountTable(
      { total: TOTAL },
      {
        slots: {
          toolbar: '<span data-test="toolbar-slot">Bulk actions</span>',
          'toolbar-end': '<span data-test="toolbar-end-slot">End</span>',
          panel: '<span data-test="panel-slot">Panel</span>',
          'name-cell': (slotProps: {
            row: TestRow
            value: unknown
            context: { heat: boolean }
          }) =>
            h(
              'span',
              {
                'data-test': 'name-slot',
                'data-value': String(slotProps.value),
                'data-heat': String(slotProps.context.heat),
              },
              slotProps.row.name,
            ),
        },
      },
    )

    expect(wrapper.find('[data-test="toolbar-slot"]').text()).toBe('Bulk actions')
    expect(wrapper.find('[data-test="toolbar-end-slot"]').text()).toBe('End')
    expect(wrapper.find('[data-test="panel-slot"]').text()).toBe('Panel')
    const nameSlot = wrapper.find(
      'tbody tr[data-row-key="r1"] [data-test="name-slot"]',
    )
    expect(nameSlot.text()).toBe('Alpha')
    expect(nameSlot.attributes('data-value')).toBe('Alpha')
    expect(nameSlot.attributes('data-heat')).toBe('true')

    const emptySlot = mountTable(
      { rows: [] },
      {
        slots: {
          empty: '<p data-test="empty-slot">Nothing here yet</p>',
        },
      },
    )
    expect(emptySlot.find('[data-test="empty-slot"]').text()).toBe(
      'Nothing here yet',
    )

    const emptyProp = mountTable({ rows: [], emptyText: 'No records' })
    expect(emptyProp.find('tbody [data-slot="empty"]').text()).toBe('No records')
  })

  it('localizes messages through per-table locale and message overrides', () => {
    const localized = mountTable({
      rows: [],
      locale: 'ru',
      messages: { empty: 'Пустой результат' },
    })
    expect(localized.find('tbody [data-slot="empty"]').text()).toBe(
      'Пустой результат',
    )

    const defaultRu = mountTable({ rows: [], locale: 'ru' })
    expect(defaultRu.find('tbody [data-slot="empty"]').text()).toBe(
      'Нет данных за этот период и с этими фильтрами.',
    )
  })
})
