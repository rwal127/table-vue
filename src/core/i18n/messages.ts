/**
 * Built-in table messages for 11 locales. Dictionaries are flat and share an
 * identical key set; `formatMessage` interpolates `:name` placeholders so
 * consumers need no external i18n library.
 */
export const TABLE_LOCALES = [
  'en',
  'uk',
  'ru',
  'es',
  'de',
  'fr',
  'pt',
  'it',
  'ja',
  'zh',
  'ko',
] as const

export type TableLocale = (typeof TABLE_LOCALES)[number]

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

export const ukMessages: TableMessages = {
  columns: 'Колонки',
  showAll: 'Показати всі',
  resetLayout: 'Скинути вигляд',
  totalRow: 'Рядок «Разом»',

  sortAsc: 'Сортувати за зростанням',
  sortDesc: 'Сортувати за спаданням',
  filter: 'Фільтр',
  pinStart: 'Закріпити на початку',
  pinEnd: 'Закріпити в кінці',
  unpin: 'Відкріпити',
  fitWidth: 'Ширина за вмістом',
  hide: 'Приховати',
  columnHeat: 'Теплова карта',
  columnMenu: 'Меню колонки',
  dragHint: 'Перетягніть, щоб перемістити колонку',
  resizeHint: 'Потягніть, щоб змінити ширину, подвійний клік — за вмістом',
  fixed: 'Закріплена',

  filterAny: 'будь-яке',
  filterContains: 'Містить',
  filterFrom: 'від',
  filterTo: 'до',
  filterRemove: 'Прибрати фільтр',
  filtersClear: 'Скинути фільтри',

  heatMap: 'Теплова карта',
  heatWorse: 'Гірше',
  heatBetter: 'Краще',
  heatToneTitle: ':better · де більше — гірше: :worse',
  rankHelp:
    'Колір порівнює рядок з іншими в колонці: найбільший — зелений, найменший — червоний; порожня клітинка (0) — без кольору.',
  rankTitle: ':label · :count · більше, ніж у :below з :others інших рядків',

  fullscreen: 'На весь екран',
  fullscreenExit: 'Згорнути',
  close: 'Закрити',

  paginationSummary: 'Показано :from–:to з :total',
  previousPage: 'Попередня сторінка',
  nextPage: 'Наступна сторінка',

  selectRow: 'Вибрати рядок',
  selectAll: 'Вибрати всі рядки',

  empty: 'Немає даних за цей період і з цими фільтрами.',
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

export const esMessages: TableMessages = {
  columns: 'Columnas',
  showAll: 'Mostrar todo',
  resetLayout: 'Restablecer vista',
  totalRow: 'Fila de totales',

  sortAsc: 'Ordenar ascendente',
  sortDesc: 'Ordenar descendente',
  filter: 'Filtrar',
  pinStart: 'Fijar al inicio',
  pinEnd: 'Fijar al final',
  unpin: 'Desfijar',
  fitWidth: 'Ajustar ancho al contenido',
  hide: 'Ocultar',
  columnHeat: 'Mapa de calor',
  columnMenu: 'Menú de columna',
  dragHint: 'Arrastra para mover la columna',
  resizeHint: 'Arrastra para cambiar el ancho, doble clic para ajustar al contenido',
  fixed: 'Fija',

  filterAny: 'cualquiera',
  filterContains: 'Contiene',
  filterFrom: 'desde',
  filterTo: 'hasta',
  filterRemove: 'Quitar filtro',
  filtersClear: 'Limpiar filtros',

  heatMap: 'Mapa de calor',
  heatWorse: 'Peor',
  heatBetter: 'Mejor',
  heatToneTitle: ':better · donde más es peor: :worse',
  rankHelp:
    'El color compara la fila con las demás de la columna: el máximo es verde, el mínimo rojo; una celda vacía (0) no tiene color.',
  rankTitle: ':label · :count · más que :below de :others otras filas',

  fullscreen: 'Pantalla completa',
  fullscreenExit: 'Salir de pantalla completa',
  close: 'Cerrar',

  paginationSummary: 'Mostrando :from–:to de :total',
  previousPage: 'Página anterior',
  nextPage: 'Página siguiente',

  selectRow: 'Seleccionar fila',
  selectAll: 'Seleccionar todo',

  empty: 'No hay datos para este período y estos filtros.',
}

export const deMessages: TableMessages = {
  columns: 'Spalten',
  showAll: 'Alle anzeigen',
  resetLayout: 'Layout zurücksetzen',
  totalRow: 'Summenzeile',

  sortAsc: 'Aufsteigend sortieren',
  sortDesc: 'Absteigend sortieren',
  filter: 'Filtern',
  pinStart: 'Links anheften',
  pinEnd: 'Rechts anheften',
  unpin: 'Lösen',
  fitWidth: 'Breite an Inhalt anpassen',
  hide: 'Ausblenden',
  columnHeat: 'Heatmap',
  columnMenu: 'Spaltenmenü',
  dragHint: 'Ziehen, um die Spalte zu verschieben',
  resizeHint: 'Ziehen zum Ändern der Breite, Doppelklick zum Anpassen an den Inhalt',
  fixed: 'Fixiert',

  filterAny: 'beliebig',
  filterContains: 'Enthält',
  filterFrom: 'von',
  filterTo: 'bis',
  filterRemove: 'Filter entfernen',
  filtersClear: 'Filter löschen',

  heatMap: 'Heatmap',
  heatWorse: 'Schlechter',
  heatBetter: 'Besser',
  heatToneTitle: ':better · wo mehr schlechter ist: :worse',
  rankHelp:
    'Die Farbe vergleicht die Zeile mit den anderen in der Spalte: am höchsten ist grün, am niedrigsten rot; eine leere Zelle (0) hat keine Farbe.',
  rankTitle: ':label · :count · mehr als :below von :others anderen Zeilen',

  fullscreen: 'Vollbild',
  fullscreenExit: 'Vollbild beenden',
  close: 'Schließen',

  paginationSummary: 'Zeige :from–:to von :total',
  previousPage: 'Vorherige Seite',
  nextPage: 'Nächste Seite',

  selectRow: 'Zeile auswählen',
  selectAll: 'Alle auswählen',

  empty: 'Keine Daten für diesen Zeitraum und diese Filter.',
}

export const frMessages: TableMessages = {
  columns: 'Colonnes',
  showAll: 'Tout afficher',
  resetLayout: 'Réinitialiser la vue',
  totalRow: 'Ligne de total',

  sortAsc: 'Trier par ordre croissant',
  sortDesc: 'Trier par ordre décroissant',
  filter: 'Filtrer',
  pinStart: 'Épingler au début',
  pinEnd: 'Épingler à la fin',
  unpin: 'Détacher',
  fitWidth: 'Ajuster la largeur au contenu',
  hide: 'Masquer',
  columnHeat: 'Carte thermique',
  columnMenu: 'Menu de colonne',
  dragHint: 'Glisser pour déplacer la colonne',
  resizeHint: 'Glisser pour redimensionner, double-clic pour ajuster au contenu',
  fixed: 'Fixée',

  filterAny: 'tout',
  filterContains: 'Contient',
  filterFrom: 'de',
  filterTo: 'à',
  filterRemove: 'Supprimer le filtre',
  filtersClear: 'Effacer les filtres',

  heatMap: 'Carte thermique',
  heatWorse: 'Moins bien',
  heatBetter: 'Mieux',
  heatToneTitle: ':better · où plus est pire : :worse',
  rankHelp:
    'La couleur compare la ligne aux autres de la colonne : le plus élevé est vert, le plus bas rouge ; une cellule vide (0) n’a pas de couleur.',
  rankTitle: ':label · :count · plus que :below sur :others autres lignes',

  fullscreen: 'Plein écran',
  fullscreenExit: 'Quitter le plein écran',
  close: 'Fermer',

  paginationSummary: 'Affichage :from–:to sur :total',
  previousPage: 'Page précédente',
  nextPage: 'Page suivante',

  selectRow: 'Sélectionner la ligne',
  selectAll: 'Tout sélectionner',

  empty: 'Aucune donnée pour cette période et ces filtres.',
}

export const ptMessages: TableMessages = {
  columns: 'Colunas',
  showAll: 'Mostrar tudo',
  resetLayout: 'Redefinir layout',
  totalRow: 'Linha de total',

  sortAsc: 'Ordenar crescente',
  sortDesc: 'Ordenar decrescente',
  filter: 'Filtrar',
  pinStart: 'Fixar no início',
  pinEnd: 'Fixar no final',
  unpin: 'Desafixar',
  fitWidth: 'Ajustar largura ao conteúdo',
  hide: 'Ocultar',
  columnHeat: 'Mapa de calor',
  columnMenu: 'Menu da coluna',
  dragHint: 'Arraste para mover a coluna',
  resizeHint: 'Arraste para mudar a largura, clique duplo para ajustar ao conteúdo',
  fixed: 'Fixa',

  filterAny: 'qualquer',
  filterContains: 'Contém',
  filterFrom: 'de',
  filterTo: 'até',
  filterRemove: 'Remover filtro',
  filtersClear: 'Limpar filtros',

  heatMap: 'Mapa de calor',
  heatWorse: 'Pior',
  heatBetter: 'Melhor',
  heatToneTitle: ':better · onde mais é pior: :worse',
  rankHelp:
    'A cor compara a linha com as outras da coluna: o maior é verde, o menor vermelho; uma célula vazia (0) não tem cor.',
  rankTitle: ':label · :count · mais que :below de :others outras linhas',

  fullscreen: 'Tela cheia',
  fullscreenExit: 'Sair da tela cheia',
  close: 'Fechar',

  paginationSummary: 'Mostrando :from–:to de :total',
  previousPage: 'Página anterior',
  nextPage: 'Próxima página',

  selectRow: 'Selecionar linha',
  selectAll: 'Selecionar tudo',

  empty: 'Sem dados para este período e estes filtros.',
}

export const itMessages: TableMessages = {
  columns: 'Colonne',
  showAll: 'Mostra tutto',
  resetLayout: 'Ripristina layout',
  totalRow: 'Riga totale',

  sortAsc: 'Ordina crescente',
  sortDesc: 'Ordina decrescente',
  filter: 'Filtra',
  pinStart: 'Blocca all’inizio',
  pinEnd: 'Blocca alla fine',
  unpin: 'Sblocca',
  fitWidth: 'Adatta larghezza al contenuto',
  hide: 'Nascondi',
  columnHeat: 'Mappa di calore',
  columnMenu: 'Menu colonna',
  dragHint: 'Trascina per spostare la colonna',
  resizeHint: 'Trascina per cambiare la larghezza, doppio clic per adattare al contenuto',
  fixed: 'Fissa',

  filterAny: 'qualsiasi',
  filterContains: 'Contiene',
  filterFrom: 'da',
  filterTo: 'a',
  filterRemove: 'Rimuovi filtro',
  filtersClear: 'Cancella filtri',

  heatMap: 'Mappa di calore',
  heatWorse: 'Peggio',
  heatBetter: 'Meglio',
  heatToneTitle: ':better · dove più è peggio: :worse',
  rankHelp:
    'Il colore confronta la riga con le altre nella colonna: il valore più alto è verde, il più basso rosso; una cella vuota (0) non ha colore.',
  rankTitle: ':label · :count · più di :below su :others altre righe',

  fullscreen: 'Schermo intero',
  fullscreenExit: 'Esci da schermo intero',
  close: 'Chiudi',

  paginationSummary: 'Visualizzati :from–:to di :total',
  previousPage: 'Pagina precedente',
  nextPage: 'Pagina successiva',

  selectRow: 'Seleziona riga',
  selectAll: 'Seleziona tutto',

  empty: 'Nessun dato per questo periodo e questi filtri.',
}

export const jaMessages: TableMessages = {
  columns: '列',
  showAll: 'すべて表示',
  resetLayout: 'レイアウトをリセット',
  totalRow: '合計行',

  sortAsc: '昇順で並べ替え',
  sortDesc: '降順で並べ替え',
  filter: 'フィルター',
  pinStart: '先頭に固定',
  pinEnd: '末尾に固定',
  unpin: '固定解除',
  fitWidth: '内容に合わせて幅を調整',
  hide: '非表示',
  columnHeat: 'ヒートマップ',
  columnMenu: '列メニュー',
  dragHint: 'ドラッグして列を移動',
  resizeHint: 'ドラッグして幅を変更、ダブルクリックで内容に合わせる',
  fixed: '固定',

  filterAny: 'すべて',
  filterContains: '次を含む',
  filterFrom: '最小',
  filterTo: '最大',
  filterRemove: 'フィルターを削除',
  filtersClear: 'フィルターをクリア',

  heatMap: 'ヒートマップ',
  heatWorse: '低い',
  heatBetter: '高い',
  heatToneTitle: ':better · 高いほど悪い場合: :worse',
  rankHelp:
    '色は同じ列の他の行と比較します。最大は緑、最小は赤、空のセル (0) は色なしです。',
  rankTitle: ':label · :count · 他 :others 行中 :below 行より多い',

  fullscreen: '全画面表示',
  fullscreenExit: '全画面を終了',
  close: '閉じる',

  paginationSummary: ':total 件中 :from–:to 件を表示',
  previousPage: '前のページ',
  nextPage: '次のページ',

  selectRow: '行を選択',
  selectAll: 'すべて選択',

  empty: 'この期間とフィルターに一致するデータがありません。',
}

export const zhMessages: TableMessages = {
  columns: '列',
  showAll: '显示全部',
  resetLayout: '重置布局',
  totalRow: '合计行',

  sortAsc: '升序排列',
  sortDesc: '降序排列',
  filter: '筛选',
  pinStart: '固定到左侧',
  pinEnd: '固定到右侧',
  unpin: '取消固定',
  fitWidth: '按内容调整宽度',
  hide: '隐藏',
  columnHeat: '热力图',
  columnMenu: '列菜单',
  dragHint: '拖动以移动列',
  resizeHint: '拖动调整宽度，双击自适应内容',
  fixed: '已固定',

  filterAny: '任意',
  filterContains: '包含',
  filterFrom: '从',
  filterTo: '到',
  filterRemove: '移除筛选',
  filtersClear: '清除筛选',

  heatMap: '热力图',
  heatWorse: '较差',
  heatBetter: '较好',
  heatToneTitle: ':better · 越高越差时：:worse',
  rankHelp: '颜色将该行与列中其他行进行比较：最高为绿色，最低为红色；空单元格 (0) 无颜色。',
  rankTitle: ':label · :count · 高于其余 :others 行中的 :below 行',

  fullscreen: '全屏',
  fullscreenExit: '退出全屏',
  close: '关闭',

  paginationSummary: '显示第 :from–:to 项，共 :total 项',
  previousPage: '上一页',
  nextPage: '下一页',

  selectRow: '选择行',
  selectAll: '全选',

  empty: '当前时间段和筛选条件下没有数据。',
}

export const koMessages: TableMessages = {
  columns: '열',
  showAll: '모두 표시',
  resetLayout: '레이아웃 초기화',
  totalRow: '합계 행',

  sortAsc: '오름차순 정렬',
  sortDesc: '내림차순 정렬',
  filter: '필터',
  pinStart: '왼쪽에 고정',
  pinEnd: '오른쪽에 고정',
  unpin: '고정 해제',
  fitWidth: '내용에 맞게 너비 조정',
  hide: '숨기기',
  columnHeat: '히트맵',
  columnMenu: '열 메뉴',
  dragHint: '드래그하여 열 이동',
  resizeHint: '드래그하여 너비 조정, 더블클릭으로 내용에 맞춤',
  fixed: '고정됨',

  filterAny: '전체',
  filterContains: '포함',
  filterFrom: '최소',
  filterTo: '최대',
  filterRemove: '필터 제거',
  filtersClear: '필터 지우기',

  heatMap: '히트맵',
  heatWorse: '낮음',
  heatBetter: '높음',
  heatToneTitle: ':better · 높을수록 나쁜 경우: :worse',
  rankHelp:
    '색상은 같은 열의 다른 행과 비교합니다. 가장 높으면 초록색, 가장 낮으면 빨간색이며 빈 셀(0)은 색이 없습니다.',
  rankTitle: ':label · :count · 나머지 :others 행 중 :below 행보다 높음',

  fullscreen: '전체 화면',
  fullscreenExit: '전체 화면 종료',
  close: '닫기',

  paginationSummary: ':total 개 중 :from–:to 표시',
  previousPage: '이전 페이지',
  nextPage: '다음 페이지',

  selectRow: '행 선택',
  selectAll: '모두 선택',

  empty: '이 기간과 필터에 해당하는 데이터가 없습니다.',
}

export const tableMessages: Readonly<Record<TableLocale, TableMessages>> = {
  en: enMessages,
  uk: ukMessages,
  ru: ruMessages,
  es: esMessages,
  de: deMessages,
  fr: frMessages,
  pt: ptMessages,
  it: itMessages,
  ja: jaMessages,
  zh: zhMessages,
  ko: koMessages,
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
