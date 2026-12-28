/**
 * Built-in English and Russian table messages. Dictionaries are flat and
 * share an identical key set; `formatMessage` interpolates `:name`
 * placeholders so consumers need no external i18n library.
 */
export type TableLocale = 'en' | 'ru'

export interface TableMessages {
  // Columns menu
  columns: string
  showAll: string
  resetLayout: string
  totalRow: string

  // Column menu
  sortAsc: string
  sortDesc: string
  filter: string
  pinStart: string
  pinEnd: string
  unpin: string
  fitWidth: string
  hide: string
  columnHeat: string
  columnMenu: string
  dragHint: string
  resizeHint: string
  fixed: string

  // Filters
  filterAny: string
  filterContains: string
  filterFrom: string
  filterTo: string
  filterRemove: string
  filtersClear: string

  // Heat legend
  heatMap: string
  heatWorse: string
  heatBetter: string
  heatToneTitle: string
  rankHelp: string
  rankTitle: string

  // Fullscreen
  fullscreen: string
  fullscreenExit: string
  close: string

  // Pagination
  paginationSummary: string
  previousPage: string
  nextPage: string

  // Selection
  selectRow: string
  selectAll: string

  // States
  empty: string
}

export const enMessages: TableMessages = {
  columns: 'Columns',
  showAll: 'Show all',
  resetLayout: 'Reset layout',
  totalRow: 'Total row',

  sortAsc: 'Sort ascending',
  sortDesc: 'Sort descending',
  filter: 'Filter',
  pinStart: 'Pin to start',
  pinEnd: 'Pin to end',
  unpin: 'Unpin',
  fitWidth: 'Fit width to content',
  hide: 'Hide',
  columnHeat: 'Heat map',
  columnMenu: 'Column menu',
  dragHint: 'Drag to move the column',
  resizeHint: 'Drag to change the width, double-click to fit the content',
  fixed: 'Fixed',

  filterAny: 'any',
  filterContains: 'Contains',
  filterFrom: 'from',
  filterTo: 'to',
  filterRemove: 'Remove filter',
  filtersClear: 'Clear filters',

  heatMap: 'Heat map',
  heatWorse: 'Worse',
  heatBetter: 'Better',
  heatToneTitle: ':better · where more is worse: :worse',
  rankHelp:
    'The color compares the row with the others in the column: the most is green, the least red; an empty cell (0) has none.',
  rankTitle: ':label · :count · more than :below of :others other rows',

  fullscreen: 'Full screen',
  fullscreenExit: 'Exit full screen',
  close: 'Close',

  paginationSummary: 'Showing :from–:to of :total',
  previousPage: 'Previous page',
  nextPage: 'Next page',

  selectRow: 'Select row',
  selectAll: 'Select all',

  empty: 'No data for this period and these filters.',
}

export const ruMessages: TableMessages = {
  columns: 'Колонки',
  showAll: 'Показать все',
  resetLayout: 'Сбросить вид',
  totalRow: 'Строка «Итого»',

  sortAsc: 'Сортировать по возрастанию',
  sortDesc: 'Сортировать по убыванию',
  filter: 'Фильтр',
  pinStart: 'Закрепить в начале',
  pinEnd: 'Закрепить в конце',
  unpin: 'Открепить',
  fitWidth: 'Ширина по содержимому',
  hide: 'Скрыть',
  columnHeat: 'Тепловая карта',
  columnMenu: 'Меню колонки',
  dragHint: 'Перетащите, чтобы переставить колонку',
  resizeHint: 'Потяните, чтобы изменить ширину, двойной щелчок — по содержимому',
  fixed: 'Закреплена',

  filterAny: 'любое',
  filterContains: 'Содержит',
  filterFrom: 'от',
  filterTo: 'до',
  filterRemove: 'Убрать фильтр',
  filtersClear: 'Сбросить фильтры',

  heatMap: 'Тепловая карта',
  heatWorse: 'Хуже',
  heatBetter: 'Лучше',
  heatToneTitle: ':better · где больше — хуже: :worse',
  rankHelp:
    'Цвет сравнивает строку с остальными в колонке: больше всех — зелёный, меньше всех — красный; пустая клетка (0) — без цвета.',
  rankTitle: ':label · :count · больше, чем у :below из :others остальных строк',

  fullscreen: 'На весь экран',
  fullscreenExit: 'Свернуть',
  close: 'Закрыть',

  paginationSummary: 'Показано :from–:to из :total',
  previousPage: 'Предыдущая страница',
  nextPage: 'Следующая страница',

  selectRow: 'Выбрать строку',
  selectAll: 'Выбрать все строки',

  empty: 'Нет данных за этот период и с этими фильтрами.',
}

const PLACEHOLDER = /:([A-Za-z_][A-Za-z0-9_]*)/g

/** Replace `:name` placeholders in a template with the matching params; unknown placeholders stay as-is. */
export function formatMessage(
  template: string,
  params?: Readonly<Record<string, string | number>>,
): string {
  if (params === undefined) {
    return template
  }

  return template.replace(PLACEHOLDER, (match: string, name: string) => {
    const value = Object.hasOwn(params, name) ? params[name] : undefined

    return value === undefined ? match : String(value)
  })
}
