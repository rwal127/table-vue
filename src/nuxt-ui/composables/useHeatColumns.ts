import { computed, h } from 'vue'
import {
  useTableI18n,
  type HeatPolarity,
  type TableColumnDef,
  type TableRowBase,
} from '../../core'
import { heatCell } from '../utils/heatCell'

type ColumnBasics<Row extends TableRowBase> = Pick<
  TableColumnDef<Row>,
  'id' | 'label' | 'icon' | 'description'
>

type ColumnExtras<Row extends TableRowBase> = Partial<
  Pick<TableColumnDef<Row>, 'color' | 'iconTitle' | 'placeholder' | 'sortable'>
>

export interface ShareColumnOptions<Row extends TableRowBase>
  extends ColumnBasics<Row>,
    ColumnExtras<Row> {
  /** Which way the share reads: where more is worse, a high share is red. */
  polarity: HeatPolarity
  count: (row: Row) => number
  /** The percentage the count is of, or null where it is of nothing. */
  share: (row: Row) => number | null
  /** What hovering a cell says. */
  title: (row: Row) => string
}

export interface RankColumnOptions<Row extends TableRowBase>
  extends ColumnBasics<Row>,
    ColumnExtras<Row> {
  /** The count; null where there is none to show (e.g. a total row). */
  value: (row: Row) => number | null
}

/**
 * Column builders for heat tables: a share heat column (a count with the
 * percentage it is of) and a rank heat column (a count colored by where the
 * row stands among the others; the table works the rank out), with numbers
 * written in the active locale.
 */
export function useHeatColumns<Row extends TableRowBase>() {
  const { t, locale } = useTableI18n()
  const numberFormat = computed(() => new Intl.NumberFormat(locale.value))

  function formatNumber(value: number): string {
    return numberFormat.value.format(value)
  }

  function shareColumn({
    polarity,
    count,
    share,
    title,
    sortable = true,
    ...column
  }: ShareColumnOptions<Row>): TableColumnDef<Row> {
    return {
      ...column,
      filter: 'percent',
      filterValue: (row) => share(row) ?? 0,
      // Sorted by the count; filtered by the share.
      sortValue: count,
      sortable,
      heat: 'share',
      skeleton: 'tile',
      cell: (row, { fixed, heat, hiddenTones }) =>
        heatCell({
          count: count(row),
          countLabel: formatNumber(count(row)),
          share: share(row),
          polarity,
          fixed,
          heat,
          hiddenTones,
          title: title(row),
        }),
    }
  }

  function rankColumn({
    value,
    sortable = true,
    ...column
  }: RankColumnOptions<Row>): TableColumnDef<Row> {
    return {
      ...column,
      filter: 'number',
      filterValue: value,
      sortable,
      heat: 'rank',
      skeleton: 'tile',
      cell: (row, { fixed, heat, hiddenTones, rank }) => {
        const count = value(row)

        if (count === null) {
          return h(
            'div',
            {
              class: [
                'flex h-8 items-center rounded-[3px] px-2 text-sm text-dimmed ring-1 ring-inset ring-default',
                fixed ? '' : 'min-w-24',
              ],
            },
            '—',
          )
        }

        return heatCell({
          count,
          countLabel: formatNumber(count),
          share: rank?.scale ?? null,
          showShare: false,
          polarity: 'positive',
          fixed,
          heat,
          hiddenTones,
          title:
            rank === null
              ? `${column.label} · ${formatNumber(count)}`
              : t('rankTitle', {
                  label: column.label,
                  count: formatNumber(count),
                  below: formatNumber(rank.below),
                  others: formatNumber(rank.others),
                }),
        })
      },
    }
  }

  return { formatNumber, shareColumn, rankColumn }
}
