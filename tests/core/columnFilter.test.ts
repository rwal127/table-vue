import { describe, expect, it } from 'vitest'
import { isFilterActive, matchesFilter, parseBound } from '../../src/core'
import type { ColumnFilter, FilterKind } from '../../src/core'

function filter(
  kind: FilterKind,
  values: Partial<Omit<ColumnFilter, 'kind'>> = {},
): ColumnFilter {
  return { id: 'x', kind, text: '', min: '', max: '', ...values }
}

describe('columnFilter', () => {
  it('blank bounds are open and a comma reads as a decimal point', () => {
    expect(parseBound('')).toBeNull()
    expect(parseBound('  ')).toBeNull()
    expect(parseBound(null)).toBeNull()
    expect(parseBound(undefined)).toBeNull()
    expect(parseBound('abc')).toBeNull()
    expect(parseBound('12,5')).toBe(12.5)
    expect(parseBound(' 12,5 ')).toBe(12.5)
    expect(parseBound('-3,25')).toBe(-3.25)
    expect(parseBound(7)).toBe(7)
    expect(parseBound(0)).toBe(0)
  })

  it('a filter with nothing typed in lets every row through', () => {
    expect(isFilterActive(filter('text'))).toBe(false)
    expect(isFilterActive(filter('number'))).toBe(false)
    expect(isFilterActive(filter('percent'))).toBe(false)
    expect(isFilterActive(filter('text', { text: '  ' }))).toBe(false)
    expect(isFilterActive(filter('number', { min: ' ', max: '' }))).toBe(false)
    expect(matchesFilter(filter('percent'), 42)).toBe(true)
    expect(matchesFilter(filter('percent'), null)).toBe(true)
    expect(matchesFilter(filter('text', { text: '  ' }), 'Абрамова')).toBe(true)
  })

  it('text matches a part of the value, whatever the case', () => {
    expect(
      matchesFilter(filter('text', { text: 'ИНГА' }), 'Абрамова Инга Фёдоровна'),
    ).toBe(true)
    expect(
      matchesFilter(filter('text', { text: 'олег' }), 'Абрамова Инга Фёдоровна'),
    ).toBe(false)
    expect(isFilterActive(filter('text', { text: ' инга ' }))).toBe(true)
    expect(matchesFilter(filter('text', { text: '42' }), 420)).toBe(true)
    expect(matchesFilter(filter('text', { text: 'value' }), null)).toBe(false)
  })

  it('ranges include both bounds, and either bound may be open', () => {
    expect(matchesFilter(filter('percent', { min: '20', max: '30' }), 20)).toBe(true)
    expect(matchesFilter(filter('percent', { min: '20', max: '30' }), 30)).toBe(true)
    expect(matchesFilter(filter('percent', { min: '20', max: '30' }), 31)).toBe(false)
    expect(matchesFilter(filter('number', { min: '100' }), 99)).toBe(false)
    expect(matchesFilter(filter('number', { min: '100' }), 100)).toBe(true)
    expect(matchesFilter(filter('number', { max: '100' }), 99)).toBe(true)
    expect(matchesFilter(filter('number', { max: '100' }), 101)).toBe(false)
    expect(matchesFilter(filter('number', { min: '1' }), null)).toBe(false)
    expect(isFilterActive(filter('percent', { min: '12,5' }))).toBe(true)
    expect(matchesFilter(filter('percent', { min: '12,5', max: '20,5' }), 15)).toBe(true)
    expect(matchesFilter(filter('number', { min: '2,5' }), '3,5')).toBe(true)
  })

  it('matches text bounds through the shared parsing rules', () => {
    expect(matchesFilter(filter('number', { min: '0' }), 0)).toBe(true)
    expect(matchesFilter(filter('number', { min: '0' }), -1)).toBe(false)
    expect(matchesFilter(filter('percent', { max: '0' }), 0)).toBe(true)
    expect(matchesFilter(filter('percent', { min: 'abc' }), 12)).toBe(true)
  })
})
