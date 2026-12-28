/**
 * A share heatmap: a percentage falls into one of four 25-point steps, and
 * the step picks one of four colors, red (the bad end) → orange → yellow →
 * green (the good end). Which end is good depends on the column's polarity: a
 * high share is green for `positive`, red for `negative`, and grey for
 * `neutral` whatever its share. The colors are `--vt-heat-1..4` and
 * `--vt-heat-neutral` in the theme stylesheet (with `--heat-*` compatibility
 * aliases), set per theme together with the text color they take
 * (`--vt-heat-text` / `--heat-text`).
 *
 * Step 0 is "nothing there" and gets no fill. Any non-zero count lands on at
 * least step 1, even when its share rounds down to 0%, so a cell that has
 * something never looks empty.
 *
 * Red and green are hard to tell apart with red-green colour blindness, so
 * the number in every cell — never the color alone — carries the value.
 */
export const HEAT_STEPS = 4

/** Which end of the scale is good for a heat column. */
export type HeatPolarity = 'positive' | 'negative' | 'neutral'

/** A color of the scale (1 = red … 4 = green), or the neutral grey. */
export type HeatTone = number | 'neutral'

/** Where a count stands among its column. */
export interface CountRank {
  /** Its place among the column's counts above zero: 0 the least, 100 the most. */
  scale: number
  /** How many other rows have less. */
  below: number
  /** How many other rows there are. */
  others: number
}

export function heatStep(count: number, share: number | null): number {
  if (!(count > 0)) {
    return 0
  }

  const percent = share !== null && Number.isFinite(share) ? share : 0

  return Math.min(
    HEAT_STEPS,
    Math.max(1, Math.ceil(percent / (100 / HEAT_STEPS))),
  )
}

/**
 * The color a step takes for a column that reads this way: a high share is
 * green where more is better, red where more is worse, grey where neither.
 * Step 0 stays 0 — nothing there is never colored.
 */
export function heatTone(step: number, polarity: HeatPolarity): HeatTone {
  if (step < 1) {
    return 0
  }

  if (polarity === 'neutral') {
    return 'neutral'
  }

  const clamped = Math.min(step, HEAT_STEPS)

  return polarity === 'negative' ? HEAT_STEPS + 1 - clamped : clamped
}

/** The background of a tone; the theme picks the color through CSS variables. */
export function heatBackground(tone: HeatTone): string | undefined {
  if (tone === 'neutral') {
    return 'var(--vt-heat-neutral, var(--heat-neutral))'
  }

  if (tone < 1) {
    return undefined
  }

  const step = Math.min(tone, HEAT_STEPS)

  return `var(--vt-heat-${step}, var(--heat-${step}))`
}

/** Where each value of an ascending list stands: its first and last index. */
function places(sorted: readonly number[]): Map<number, { first: number; last: number }> {
  const found = new Map<number, { first: number; last: number }>()

  sorted.forEach((value, index) => {
    const place = found.get(value)
    if (place === undefined) {
      found.set(value, { first: index, last: index })
    } else {
      place.last = index
    }
  })

  return found
}

/**
 * Ranks the counts of a column that has no scale of its own. A count stands
 * among the rows with a count above zero — a zero is an empty cell and stays
 * out — rows tied on it sharing the middle of the places they take, so a
 * count most rows beat reads low however far the top few run. The places are
 * then stretched so the least count is 0 (red) and the most 100 (green),
 * however many rows share either. A column of one distinct count puts it at
 * the top. `below` and `others` say it in rows, ties not counted as less.
 * The places are found once, so asking every cell of a column stays cheap.
 */
export function countRanks(values: readonly number[]): (value: number) => CountRank {
  const ascending = (a: number, b: number): number => a - b
  const all = places([...values].sort(ascending))
  const counted = [
    ...places(values.filter((value) => value > 0).sort(ascending)).entries(),
  ].map(([value, place]) => [value, (place.first + place.last) / 2] as const)
  const middles = new Map(counted)
  const least = counted[0]?.[1] ?? 0
  const most = counted[counted.length - 1]?.[1] ?? 0
  const others = Math.max(0, values.length - 1)

  return (value: number): CountRank => {
    const middle = middles.get(value)

    return {
      scale:
        middle === undefined || most <= least
          ? 100
          : Math.round(((middle - least) / (most - least)) * 100),
      below:
        all.get(value)?.first ??
        values.filter((candidate) => candidate < value).length,
      others,
    }
  }
}

/** The percentages a step covers, for the legend: [from, to]. */
export function heatRange(step: number): [number, number] {
  const width = 100 / HEAT_STEPS

  return [step === 1 ? 1 : (step - 1) * width + 1, step * width]
}
