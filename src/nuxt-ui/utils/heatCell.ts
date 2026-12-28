import { h, type VNode } from 'vue'
import {
  heatBackground,
  heatStep,
  heatTone,
  type HeatPolarity,
} from '../../core'

/**
 * One heat cell: a count and its share together, tinted by the share in four
 * 25-point steps, the ends swapped where more is worse. An empty count is an
 * outline; a count without a share (nothing to take it of) keeps its number
 * and takes no tint. A color the legend switched off keeps its cell's number
 * but takes the tint away.
 */
export interface HeatCellOptions {
  count: number
  /** The count as the cell writes it. */
  countLabel: string
  /** A percentage, or null where the count is of nothing. */
  share: number | null
  polarity: HeatPolarity
  /** The viewer set the column's width: the share steps out when it is narrow. */
  fixed: boolean
  /** The heat map is on here; off, the cell keeps its numbers and no tint. */
  heat: boolean
  hiddenTones: ReadonlySet<number>
  /** Whether the share is written beside the count (a rank colors only). */
  showShare?: boolean
  /** What hovering a cell that has a count says. */
  title?: string
}

const HEAT_TEXT = 'var(--vt-heat-text, var(--heat-text))'

export function heatCell(options: HeatCellOptions): VNode {
  const step = options.share === null ? 0 : heatStep(options.count, options.share)
  const tone = heatTone(step, options.polarity)
  const tinted =
    options.heat &&
    step > 0 &&
    (tone === 'neutral' || !options.hiddenTones.has(tone))

  return h(
    'div',
    {
      class: [
        'flex h-8 items-center justify-between gap-3 rounded-[3px] px-2 tabular-nums transition-colors',
        // At a set width the cell follows the column (a size container
        // for its share, which steps out when the column gets narrow).
        options.fixed ? '@container' : 'min-w-24',
        tinted ? '' : 'ring-1 ring-inset ring-default',
        options.count > 0 ? (tinted ? '' : 'text-toned') : 'text-dimmed',
      ],
      style: tinted
        ? {
            color: HEAT_TEXT,
            backgroundColor: heatBackground(tone),
          }
        : undefined,
      title: options.count > 0 ? options.title : undefined,
    },
    [
      h(
        'span',
        {
          class: [
            'min-w-0 truncate',
            options.count > 0 ? 'text-sm font-medium' : 'text-sm',
          ],
        },
        options.countLabel,
      ),
      options.share === null || options.showShare === false
        ? null
        : h(
            'span',
            { class: 'shrink-0 text-xs @max-[5rem]:hidden' },
            `${options.share}%`,
          ),
    ],
  )
}
