import { describe, expect, it } from 'vitest'
import {
  countRanks,
  HEAT_STEPS,
  heatBackground,
  heatRange,
  heatStep,
  heatTone,
} from '../../src/core'

describe('heatStep', () => {
  it('nothing there is step 0 and stays untinted', () => {
    expect(heatStep(0, 0)).toBe(0)
    expect(heatStep(0, null)).toBe(0)
    expect(heatStep(0, 50)).toBe(0)
    expect(heatStep(-1, 50)).toBe(0)
    expect(heatBackground(0)).toBeUndefined()
    expect(heatTone(0, 'positive')).toBe(0)
    expect(heatTone(0, 'negative')).toBe(0)
    expect(heatTone(0, 'neutral')).toBe(0)
  })

  it('shares fall into 25-point steps, the upper bound included', () => {
    expect(HEAT_STEPS).toBe(4)
    expect(heatStep(1, 1)).toBe(1)
    expect(heatStep(5, 25)).toBe(1)
    expect(heatStep(5, 26)).toBe(2)
    expect(heatStep(5, 50)).toBe(2)
    expect(heatStep(5, 51)).toBe(3)
    expect(heatStep(5, 75)).toBe(3)
    expect(heatStep(5, 76)).toBe(4)
    expect(heatStep(5, 100)).toBe(4)
    expect(heatStep(5, 250)).toBe(HEAT_STEPS)
  })

  it('a non-zero count is never untinted, even when its share rounds to 0%', () => {
    expect(heatStep(1, 0)).toBe(1)
    expect(heatStep(1, null)).toBe(1)
    expect(heatStep(1, Number.NaN)).toBe(1)
  })

  it('each step takes its own theme color, red first and green last', () => {
    expect([1, 2, 3, 4].map(heatBackground)).toEqual([
      'var(--vt-heat-1, var(--heat-1))',
      'var(--vt-heat-2, var(--heat-2))',
      'var(--vt-heat-3, var(--heat-3))',
      'var(--vt-heat-4, var(--heat-4))',
    ])
    expect(heatBackground(9)).toBe('var(--vt-heat-4, var(--heat-4))')
  })

  it('the legend ranges cover 1–100 without gaps', () => {
    expect([1, 2, 3, 4].map(heatRange)).toEqual([
      [1, 25],
      [26, 50],
      [51, 75],
      [76, 100],
    ])
  })

  it('where more is better a high share is green, where more is worse it is red', () => {
    expect([1, 2, 3, 4].map((step) => heatTone(step, 'positive'))).toEqual([
      1, 2, 3, 4,
    ])
    expect([1, 2, 3, 4].map((step) => heatTone(step, 'negative'))).toEqual([
      4, 3, 2, 1,
    ])
    expect(heatTone(9, 'positive')).toBe(4)
    expect(heatTone(9, 'negative')).toBe(1)
    // 100% of a negative share is red, 5% is green.
    expect(heatBackground(heatTone(heatStep(10, 100), 'negative'))).toBe(
      'var(--vt-heat-1, var(--heat-1))',
    )
    expect(heatBackground(heatTone(heatStep(1, 5), 'negative'))).toBe(
      'var(--vt-heat-4, var(--heat-4))',
    )
  })

  it('a neutral column is grey whatever its share', () => {
    expect([1, 2, 3, 4].map((step) => heatTone(step, 'neutral'))).toEqual([
      'neutral',
      'neutral',
      'neutral',
      'neutral',
    ])
    expect(heatBackground('neutral')).toBe(
      'var(--vt-heat-neutral, var(--heat-neutral))',
    )
  })

  it('a count is colored by its place among the rows above zero, stretched from the least to the most', () => {
    // Many rows tied at the least non-zero count still read red; zeros stay out.
    const rank = countRanks([0, 0, 11, 11, 11, 14, 20, 20])

    expect(rank(11).scale).toBe(0)
    expect(rank(14).scale).toBe(57)
    expect(rank(20).scale).toBe(100)
    expect(rank(11)).toEqual({ scale: 0, below: 2, others: 7 })
    expect(rank(20)).toEqual({ scale: 100, below: 6, others: 7 })
    expect(heatStep(11, rank(11).scale)).toBe(1)
    expect(heatStep(20, rank(20).scale)).toBe(4)
    // A zero is an empty cell, whatever its rank says.
    expect(heatStep(0, rank(0).scale)).toBe(0)

    // A count most rows beat stays high though a few outliers run far ahead.
    const skewed = countRanks([
      ...Array(57).fill(11),
      ...Array(40).fill(14),
      20,
      30,
      45,
      60,
      80,
      100,
      150,
      200,
    ])
    expect(heatStep(11, skewed(11).scale)).toBe(1)
    expect(heatStep(14, skewed(14).scale)).toBe(3)
    expect(heatStep(200, skewed(200).scale)).toBe(4)

    // One distinct count: nothing to compare it with, it stands at the top.
    expect(countRanks([0, 7, 7])(7).scale).toBe(100)
    expect(countRanks([])(3).scale).toBe(100)
    expect(countRanks([])(3).others).toBe(0)
  })
})
