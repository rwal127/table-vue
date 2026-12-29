import { describe, expect, it } from 'vitest'
import {
  enMessages,
  formatMessage,
  ruMessages,
  TABLE_LOCALES,
  tableMessages,
} from '../../src/core'
import type { TableMessages } from '../../src/core'

const EXPECTED_KEYS: ReadonlyArray<keyof TableMessages> = [
  'columns',
  'showAll',
  'resetLayout',
  'totalRow',
  'sortAsc',
  'sortDesc',
  'filter',
  'pinStart',
  'pinEnd',
  'unpin',
  'fitWidth',
  'hide',
  'columnHeat',
  'columnMenu',
  'dragHint',
  'resizeHint',
  'fixed',
  'filterAny',
  'filterContains',
  'filterFrom',
  'filterTo',
  'filterRemove',
  'filtersClear',
  'heatMap',
  'heatWorse',
  'heatBetter',
  'heatToneTitle',
  'rankHelp',
  'rankTitle',
  'fullscreen',
  'fullscreenExit',
  'close',
  'paginationSummary',
  'previousPage',
  'nextPage',
  'selectRow',
  'selectAll',
  'empty',
]

function placeholders(template: string): string[] {
  return [...template.matchAll(/:([A-Za-z_][A-Za-z0-9_]*)/g)]
    .map((match) => match[1] ?? '')
    .filter((name) => name !== '')
    .sort()
}

describe('i18n', () => {
  it('all 10 built-in locales define the complete identical key set', () => {
    const expected = [...EXPECTED_KEYS].sort()

    expect(TABLE_LOCALES).toHaveLength(10)
    expect(Object.keys(tableMessages).sort()).toEqual([...TABLE_LOCALES].sort())

    for (const locale of TABLE_LOCALES) {
      const dict = tableMessages[locale]
      expect(Object.keys(dict).sort()).toEqual(expected)

      for (const key of EXPECTED_KEYS) {
        expect(dict[key].trim()).not.toBe('')
      }
    }
  })

  it('every key has matching placeholders across all 10 locales', () => {
    for (const locale of TABLE_LOCALES) {
      const dict = tableMessages[locale]

      for (const key of EXPECTED_KEYS) {
        expect(placeholders(dict[key])).toEqual(placeholders(enMessages[key]))
      }
    }
  })

  it('templates expect the documented interpolation keys', () => {
    expect(placeholders(enMessages.paginationSummary)).toEqual([
      'from',
      'to',
      'total',
    ])
    expect(placeholders(ruMessages.paginationSummary)).toEqual([
      'from',
      'to',
      'total',
    ])
    expect(placeholders(enMessages.heatToneTitle)).toEqual(['better', 'worse'])
    expect(placeholders(ruMessages.heatToneTitle)).toEqual(['better', 'worse'])
    expect(placeholders(enMessages.rankTitle)).toEqual([
      'below',
      'count',
      'label',
      'others',
    ])
    expect(placeholders(enMessages.rankHelp)).toEqual([])
  })

  it('formatMessage returns the template untouched without params', () => {
    expect(formatMessage('Plain text')).toBe('Plain text')
    expect(formatMessage(':from–:to of :total')).toBe(':from–:to of :total')
    expect(formatMessage('')).toBe('')
  })

  it('formatMessage replaces each :param placeholder with its value', () => {
    expect(
      formatMessage(':from–:to of :total', { from: 1, to: 25, total: 100 }),
    ).toBe('1–25 of 100')
    expect(formatMessage(':count items', { count: 0 })).toBe('0 items')
    expect(formatMessage(':a :a', { a: 'x' })).toBe('x x')
    expect(
      formatMessage(enMessages.paginationSummary, { from: 26, to: 50, total: 200 }),
    ).toBe('Showing 26–50 of 200')
    expect(
      formatMessage(ruMessages.paginationSummary, { from: 26, to: 50, total: 200 }),
    ).toBe('Показано 26–50 из 200')
    expect(
      formatMessage(enMessages.heatToneTitle, {
        better: '26–50%',
        worse: '51–75%',
      }),
    ).toBe('26–50% · where more is worse: 51–75%')
  })

  it('formatMessage keeps unknown placeholders and does not re-interpolate values', () => {
    expect(formatMessage(':missing and :present', { present: 'ok' })).toBe(
      ':missing and ok',
    )
    expect(formatMessage(':a-:b', { a: ':b', b: 'z' })).toBe(':b-z')
    expect(formatMessage(':x', { y: 1 })).toBe(':x')
    expect(formatMessage('a:b is text', { a: 'no' })).toBe('a:b is text')
    expect(formatMessage(':toString', {})).toBe(':toString')
  })
})
