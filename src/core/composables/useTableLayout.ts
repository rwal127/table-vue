import {
  computed,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue'
import {
  browserStorage,
  readTableLayout,
  writeTableLayout,
  type StorageLike,
  type TableLayout,
} from '../utils/tableLayout'

export interface UseTableLayoutOptions {
  /** Where the layout is stored. A null or empty key disables persistence. */
  key: MaybeRefOrGetter<string | null>
  /** The layout to use when nothing is stored, and to restore on reset. */
  defaults: TableLayout
  /** Custom storage adapter. Omitted uses browser localStorage; null disables storage. */
  storage?: StorageLike | null
}

export interface UseTableLayoutReturn {
  layout: ShallowRef<TableLayout>
  save: (changes?: Partial<TableLayout>) => void
  reset: () => void
  isModified: ComputedRef<boolean>
}

function cloneLayout(layout: TableLayout): TableLayout {
  return {
    hidden: [...layout.hidden],
    order: [...layout.order],
    left: [...layout.left],
    right: [...layout.right],
    widths: { ...layout.widths },
    hideTotal: layout.hideTotal,
    heat: layout.heat,
    heatOff: [...layout.heatOff],
    hiddenTones: [...layout.hiddenTones],
  }
}

/**
 * A table's persisted layout. Reads on setup and whenever the reactive key
 * changes, writes on each `save`, and restores a fresh copy of `defaults` on
 * `reset`. When the key is null or empty no storage is touched.
 */
export function useTableLayout(options: UseTableLayoutOptions): UseTableLayoutReturn {
  const defaults = cloneLayout(options.defaults)
  const layout = shallowRef<TableLayout>(cloneLayout(defaults))

  function resolveStorage(): StorageLike | null {
    return options.storage === undefined ? browserStorage() : options.storage
  }

  function currentKey(): string | null {
    const key = toValue(options.key)

    return typeof key === 'string' && key !== '' ? key : null
  }

  function load(): void {
    const key = currentKey()
    const storage = resolveStorage()

    layout.value =
      key === null || storage === null
        ? cloneLayout(defaults)
        : readTableLayout(storage, key, cloneLayout(defaults))
  }

  function save(changes: Partial<TableLayout> = {}): void {
    layout.value = { ...layout.value, ...changes }

    const key = currentKey()
    const storage = resolveStorage()

    if (key !== null && storage !== null) {
      writeTableLayout(storage, key, layout.value)
    }
  }

  function reset(): void {
    layout.value = cloneLayout(defaults)

    const key = currentKey()
    const storage = resolveStorage()

    if (key !== null && storage !== null) {
      writeTableLayout(storage, key, layout.value)
    }
  }

  load()
  watch(() => toValue(options.key), () => load())

  const isModified = computed(
    () => JSON.stringify(layout.value) !== JSON.stringify(defaults),
  )

  return { layout, save, reset, isModified }
}
