/**
 * Client-side column filters, applied in the browser to the rows a table
 * already has. A text column filters by substring; a numeric column by a
 * range of numbers; a percentage column by a range of percentages. Bounds are
 * inclusive and either bound may stay blank (open).
 */
export type FilterKind = 'text' | 'number' | 'percent'

export interface ColumnFilter {
  id: string
  kind: FilterKind
  /** What a text filter looks for, as typed. */
  text: string
  /** The range bounds as typed; blank is open. */
  min: string
  max: string
}

export function parseBound(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || String(value).trim() === '') {
    return null
  }

  const number = Number(String(value).replace(',', '.'))

  return Number.isFinite(number) ? number : null
}

/** A filter with nothing typed into it filters nothing. */
export function isFilterActive(filter: ColumnFilter): boolean {
  return filter.kind === 'text'
    ? filter.text.trim() !== ''
    : parseBound(filter.min) !== null || parseBound(filter.max) !== null
}

export function matchesFilter(
  filter: ColumnFilter,
  value: string | number | null,
): boolean {
  if (!isFilterActive(filter)) {
    return true
  }

  if (filter.kind === 'text') {
    return String(value ?? '')
      .toLocaleLowerCase()
      .includes(filter.text.trim().toLocaleLowerCase())
  }

  const number = typeof value === 'number' ? value : parseBound(value)
  const min = parseBound(filter.min)
  const max = parseBound(filter.max)

  if (number === null) {
    return false
  }

  return (min === null || number >= min) && (max === null || number <= max)
}
