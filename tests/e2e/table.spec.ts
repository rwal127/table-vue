import { expect, test, type Locator, type Page } from '@playwright/test'

const ANALYTICS = '[data-testid="analytics-demo"]'
const SERVER = '[data-testid="server-demo"]'

function analyticsHeaders(page: Page): Locator {
  return page.locator(`${ANALYTICS} thead tr[data-slot="tr"] th`)
}

function serverHeaders(page: Page): Locator {
  return page.locator(`${SERVER} thead tr[data-slot="tr"] th`)
}

function header(page: Page, label: string): Locator {
  return analyticsHeaders(page).filter({ hasText: label }).first()
}

function dataRows(page: Page): Locator {
  return page.locator(`${ANALYTICS} tbody tr:not([data-pinned])`)
}

function bodyRows(page: Page): Locator {
  return page.locator(`${ANALYTICS} tbody tr`)
}

function totalRow(page: Page): Locator {
  return page.locator(`${ANALYTICS} tbody tr[data-pinned="top"]`)
}

function analyticsBox(page: Page): Locator {
  return page.locator(
    `${ANALYTICS} div.relative.overflow-hidden.rounded-lg`,
  )
}

async function headerLabels(page: Page): Promise<string[]> {
  const texts = await analyticsHeaders(page).allInnerTexts()

  return texts.map((text) => text.trim())
}

async function cellCount(cell: Locator): Promise<number> {
  const text = await cell.innerText()
  const firstLine = text.trim().split('\n')[0] ?? ''

  return Number(firstLine.replace(/[^0-9]/g, ''))
}

async function sumColumn(rows: Locator, columnIndex: number): Promise<number> {
  let sum = 0

  for (const row of await rows.all()) {
    sum += await cellCount(row.locator('td').nth(columnIndex))
  }

  return sum
}

async function selectLocale(page: Page, label: string): Promise<void> {
  await page.getByTestId('locale-menu').click()
  const menu = page.getByRole('menu')
  await expect(menu).toBeVisible()
  await menu.getByRole('menuitemcheckbox', { name: label }).click()
  await expect(menu).toHaveCount(0)
}

async function openColumnMenu(page: Page, label: string): Promise<void> {
  await header(page, label)
    .getByRole('button', { name: 'Column menu' })
    .click()
  await expect(page.getByRole('menu')).toBeVisible()
}

function cellBackground(cell: Locator): Promise<string> {
  return cell
    .locator('div')
    .first()
    .evaluate((element) => getComputedStyle(element).backgroundColor)
}

function cellStyleAttribute(cell: Locator): Promise<string> {
  return cell
    .locator('div')
    .first()
    .evaluate((element) => element.getAttribute('style') ?? '')
}

function parseColorAlpha(color: string): number {
  const slash = color.match(/\/\s*([0-9.]+)\s*\)/)

  if (slash !== null) {
    return Number(slash[1] ?? 1)
  }

  const functional = color.match(/^rgba?\((.+)\)$/)

  if (functional !== null) {
    const parts = (functional[1] ?? '').split(/[,\s]+/).filter(Boolean)

    return parts.length >= 4 ? Number(parts[3]) : 1
  }

  return 1
}

function insetRingColor(boxShadow: string): string | null {
  const match = boxShadow.match(
    /((?:rgba?|oklab|oklch|color)\([^)]*\))\s+0px 0px 0px 1px inset/,
  )

  return match?.[1] ?? null
}

async function stableHeight(page: Page, box: Locator): Promise<number> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve()
          })
        })
      }),
  )

  const bounds = await box.boundingBox()

  if (bounds === null) {
    throw new Error('Expected a measurable table box')
  }

  return bounds.height
}

test('heatmaps render share and rank cells, pinned total and legend toggles', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()

  const rows = dataRows(page)
  await expect(rows).toHaveCount(19)
  await expect(totalRow(page)).toHaveCount(1)
  await expect(totalRow(page)).toContainText('Total')

  const swatches = page.locator(
    '[role="group"][aria-label="Heat map"] button[aria-pressed]',
  )
  await expect(swatches).toHaveCount(4)

  const toneColor = async (index: number): Promise<string> =>
    swatches.nth(index).evaluate((element) => getComputedStyle(element).backgroundColor)

  const tone1 = await toneColor(0)
  const tone4 = await toneColor(3)
  expect(tone1).not.toBe(tone4)

  const highRow = rows.nth(9)
  const lowRow = rows.nth(15)

  const conversionHigh = highRow.locator('td').nth(4)
  const conversionLow = lowRow.locator('td').nth(4)
  const bounceLow = highRow.locator('td').nth(5)
  const bounceHigh = lowRow.locator('td').nth(5)
  const neutralHigh = highRow.locator('td').nth(6)
  const neutralLow = lowRow.locator('td').nth(6)

  await expect(conversionHigh).toContainText('91%')
  await expect(conversionLow).toContainText('8%')
  await expect(conversionHigh).toContainText('410')
  await expect(bounceHigh).toContainText('92%')

  // Positive polarity: the larger share is green (tone 4), the smaller red.
  expect(await cellBackground(conversionHigh)).toBe(tone4)
  expect(await cellBackground(conversionLow)).toBe(tone1)

  // Negative polarity flips the scale: a high bounce share is red (tone 1).
  expect(await cellBackground(bounceLow)).toBe(tone4)
  expect(await cellBackground(bounceHigh)).toBe(tone1)

  // Neutral polarity stays grey whatever the share.
  const neutralBackground = await cellBackground(neutralHigh)
  expect(neutralBackground).toBe(await cellBackground(neutralLow))
  expect(neutralBackground).not.toBe(tone1)
  expect(neutralBackground).not.toBe(tone4)
  expect(await cellStyleAttribute(neutralHigh)).toContain('--vt-heat-neutral')

  // Rank columns colour by position among all rows.
  const sessionsMin = rows.nth(5).locator('td').nth(2)
  const sessionsMax = rows.nth(6).locator('td').nth(2)
  await expect(sessionsMin).toContainText('290')
  await expect(sessionsMax).toContainText('610')
  expect(await cellBackground(sessionsMin)).toBe(tone1)
  expect(await cellBackground(sessionsMax)).toBe(tone4)
  await expect(sessionsMax.locator('div').first()).toHaveAttribute(
    'title',
    /more than 18 of 18 other rows/,
  )

  // Pinned total row sums the visible rows.
  const totalSessions = await cellCount(totalRow(page).locator('td').nth(2))
  expect(totalSessions).toBe(8270)
  expect(await sumColumn(rows, 2)).toBe(totalSessions)

  // Turning the whole heat map off drops tints but keeps every number.
  const heatSwitch = page.getByRole('switch', { name: 'Heat map' })
  await expect(heatSwitch).toHaveAttribute('aria-checked', 'true')
  await heatSwitch.click()
  await expect(heatSwitch).toHaveAttribute('aria-checked', 'false')
  await expect(swatches.nth(0)).toBeDisabled()
  await expect
    .poll(() => cellBackground(conversionHigh))
    .toBe('rgba(0, 0, 0, 0)')
  await expect(conversionHigh).toContainText('410')
  await expect(conversionHigh).toContainText('91%')

  await heatSwitch.click()
  await expect(heatSwitch).toHaveAttribute('aria-checked', 'true')
  await expect.poll(() => cellBackground(conversionHigh)).toBe(tone4)

  // Switching one legend tone off keeps numbers while dropping that tone.
  await swatches.nth(3).click()
  await expect(swatches.nth(3)).toHaveAttribute('aria-pressed', 'false')
  await expect
    .poll(() => cellBackground(conversionHigh))
    .toBe('rgba(0, 0, 0, 0)')
  expect(await cellBackground(conversionLow)).toBe(tone1)
  await expect(conversionHigh).toContainText('410')
  await expect(conversionHigh).toContainText('91%')

  await swatches.nth(3).click()
  await expect(swatches.nth(3)).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => cellBackground(conversionHigh)).toBe(tone4)
})

test('column drag reorder persists across reload while pinned stays locked', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()

  const initialOrder = await headerLabels(page)
  expect(initialOrder[0]).toBe('Team')
  await expect(header(page, 'Team')).toHaveAttribute('data-pinned', 'left')
  await expect(header(page, 'Team').locator('[draggable="true"]')).toHaveCount(0)

  // Dropping another column on the pinned header must not move anything.
  await header(page, 'Sessions')
    .locator('[draggable="true"]')
    .dragTo(header(page, 'Team'))
  await expect.poll(() => headerLabels(page)).toEqual(initialOrder)

  // Dropping on an unpinned header reorders the movable columns.
  await header(page, 'Sessions')
    .locator('[draggable="true"]')
    .dragTo(header(page, 'Goal completion'))

  await expect.poll(() => headerLabels(page)).not.toEqual(initialOrder)
  const reordered = await headerLabels(page)
  expect(reordered[0]).toBe('Team')
  expect(reordered.indexOf('Sessions')).toBeGreaterThan(2)

  await expect(header(page, 'Team')).toHaveAttribute('data-pinned', 'left')
  await expect(header(page, 'Team').locator('[draggable="true"]')).toHaveCount(0)

  await page.reload()
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()
  await expect.poll(() => headerLabels(page)).toEqual(reordered)
  await expect(header(page, 'Team')).toHaveAttribute('data-pinned', 'left')
  await expect(header(page, 'Team').locator('[draggable="true"]')).toHaveCount(0)
})

test('column resize drag changes width and double-click resets it', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()

  const regionHeader = header(page, 'Region')
  const initialBounds = await regionHeader.boundingBox()
  expect(initialBounds).not.toBeNull()
  const initialWidth = initialBounds?.width ?? 0
  expect(initialWidth).toBeGreaterThan(80)

  const handle = regionHeader.locator('[data-resize-handle]')
  const handleBounds = await handle.boundingBox()
  expect(handleBounds).not.toBeNull()

  if (handleBounds === null) {
    return
  }

  const startX = handleBounds.x + handleBounds.width / 2
  const middleY = handleBounds.y + handleBounds.height / 2

  await page.mouse.move(startX, middleY)
  await page.mouse.down()
  await page.mouse.move(startX + 90, middleY, { steps: 8 })
  await page.mouse.up()

  await expect
    .poll(async () => (await header(page, 'Region').boundingBox())?.width ?? 0)
    .toBeGreaterThan(initialWidth + 40)

  const resizedBounds = await header(page, 'Region').boundingBox()
  const resizedWidth = resizedBounds?.width ?? 0

  // Widths persist across reloads, and double-clicking the edge auto-fits.
  await page.reload()
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()
  await expect
    .poll(async () => (await header(page, 'Region').boundingBox())?.width ?? 0)
    .toBeGreaterThan(initialWidth + 40)

  await header(page, 'Region').locator('[data-resize-handle]').dblclick()
  await expect
    .poll(async () => (await header(page, 'Region').boundingBox())?.width ?? 0)
    .toBeLessThan(resizedWidth - 20)

  const resetBounds = await header(page, 'Region').boundingBox()
  expect(Math.abs((resetBounds?.width ?? 0) - initialWidth)).toBeLessThanOrEqual(2)
})

test('pin left, pin right, unpin and Columns menu controls work', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()

  const pinnedAttribute = (label: string): Promise<string | null> =>
    header(page, label).getAttribute('data-pinned')

  await openColumnMenu(page, 'Region')
  await page.getByRole('menuitem', { name: 'Pin to end' }).click()
  await expect(header(page, 'Region')).toHaveAttribute('data-pinned', 'right')
  expect(await analyticsHeaders(page).last().innerText()).toContain('Region')

  await openColumnMenu(page, 'Region')
  await page.getByRole('menuitem', { name: 'Pin to start' }).click()
  await expect(header(page, 'Region')).toHaveAttribute('data-pinned', 'left')

  await openColumnMenu(page, 'Region')
  await page.getByRole('menuitem', { name: 'Unpin' }).click()
  expect(['false', null]).toContain(await pinnedAttribute('Region'))

  // Hide a column, then bring every column back.
  const columnsButton = page.getByRole('button', { name: 'Columns', exact: true })
  await columnsButton.click()
  await expect(page.getByRole('menu')).toBeVisible()
  await page.getByRole('menuitemcheckbox', { name: 'Region' }).click()
  await expect(header(page, 'Region')).toHaveCount(0)

  await page.getByRole('menuitem', { name: 'Show all' }).click()
  await expect(header(page, 'Region')).toHaveCount(1)

  // Toggle the total row off, hide another column, then reset the layout.
  await columnsButton.click()
  await page.getByRole('menuitemcheckbox', { name: 'Total row' }).click()
  await expect(totalRow(page)).toHaveCount(0)

  await page.getByRole('menuitemcheckbox', { name: 'Signups' }).click()
  await expect(header(page, 'Signups')).toHaveCount(0)

  await page.getByRole('menuitem', { name: 'Reset layout' }).click()
  await expect(totalRow(page)).toHaveCount(1)
  await expect(header(page, 'Signups')).toHaveCount(1)
  await expect(header(page, 'Region')).toHaveCount(1)
  await expect(header(page, 'Team')).toHaveAttribute('data-pinned', 'left')
  expect(['false', null]).toContain(await pinnedAttribute('Region'))
  expect(['false', null]).toContain(await pinnedAttribute('Signups'))
})

test('client column filter narrows rows and recomputes the pinned total', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()

  const allRows = dataRows(page)
  const initialTotal = await cellCount(totalRow(page).locator('td').nth(2))
  expect(initialTotal).toBe(await sumColumn(allRows, 2))

  await openColumnMenu(page, 'Team')
  await page.getByRole('menuitem', { name: 'Filter' }).click()

  const filterInput = page.getByPlaceholder('Contains')
  await expect(filterInput).toBeFocused()
  await expect(page.getByRole('button', { name: 'Team: any' })).toBeVisible()

  await filterInput.fill('Team North')

  const filteredRows = dataRows(page)
  await expect(filteredRows).toHaveCount(3)
  await expect(
    page.getByRole('button', { name: 'Team: «Team North»' }),
  ).toBeVisible()

  for (const row of await filteredRows.all()) {
    await expect(row).toContainText('Team North')
  }

  const filteredSum = await sumColumn(filteredRows, 2)
  const filteredTotal = await cellCount(totalRow(page).locator('td').nth(2))

  expect(filteredSum).toBe(1310)
  expect(filteredTotal).toBe(filteredSum)
  expect(filteredTotal).toBeLessThan(initialTotal)
})

test('comma-decimal percent filter narrows rows properly', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()

  await openColumnMenu(page, 'Goal completion')
  await page.getByRole('menuitem', { name: 'Filter' }).click()

  const from = page.getByPlaceholder('from')
  await expect(from).toBeFocused()
  await expect(from).toHaveAttribute('type', 'text')
  await expect(from).toHaveAttribute('inputmode', 'decimal')
  await from.fill('45,5')

  await expect(
    page.getByRole('button', { name: 'Goal completion: ≥ 45,5%' }),
  ).toBeVisible()
  await expect(dataRows(page)).toHaveCount(10)
})

test('in-page fullscreen opens with header slots, closes on Escape and restores focus', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()

  await expect(page.getByTestId('fullscreen-start')).toHaveCount(0)
  await expect(page.getByTestId('fullscreen-center')).toHaveCount(0)

  const toggle = page.getByRole('button', { name: 'Full screen' })
  await toggle.click()

  const exitToggle = page.getByRole('button', { name: 'Exit full screen' })
  await expect(exitToggle).toBeVisible()
  await expect(exitToggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('fullscreen-start')).toBeVisible()
  await expect(page.getByTestId('fullscreen-center')).toBeVisible()
  await expect(page.getByTestId('fullscreen-start')).toContainText(
    'Analytics Heatmap',
  )
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()

  await page.keyboard.press('Escape')

  await expect(page.getByTestId('fullscreen-start')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Full screen' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Full screen' })).toBeFocused()
})

test('skeletons keep the exact table height with zero vertical CLS', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()

  const box = analyticsBox(page)
  await expect(box).toHaveAttribute('aria-busy', 'false')
  const loadedHeight = await stableHeight(page, box)
  expect(loadedHeight).toBeGreaterThan(300)
  await expect(bodyRows(page)).toHaveCount(20)

  // ready = false: placeholder rows and columns hold the frame.
  await page.getByTestId('mode-initial-skeleton').click()
  await expect(box).toHaveAttribute('aria-busy', 'true')
  await expect(bodyRows(page)).toHaveCount(20)
  expect(
    await page.locator(`${ANALYTICS} tbody [role="alert"]`).count(),
  ).toBeGreaterThan(0)
  await expect(page.locator(`${ANALYTICS} tbody`)).not.toContainText('Team North')
  const initialSkeletonHeight = await stableHeight(page, box)
  expect(Math.abs(initialSkeletonHeight - loadedHeight)).toBeLessThanOrEqual(1)

  await page.getByTestId('mode-loaded').click()
  await expect(box).toHaveAttribute('aria-busy', 'false')
  expect(
    Math.abs((await stableHeight(page, box)) - loadedHeight),
  ).toBeLessThanOrEqual(1)

  // loading = true: names stay, value tiles swap to skeletons.
  await page.getByTestId('mode-loading').click()
  await expect(box).toHaveAttribute('aria-busy', 'true')
  await expect(bodyRows(page)).toHaveCount(20)
  expect(
    await page.locator(`${ANALYTICS} tbody [role="alert"]`).count(),
  ).toBeGreaterThan(0)
  await expect(dataRows(page).first()).toContainText('Team North')
  const valueSkeletonHeight = await stableHeight(page, box)
  expect(Math.abs(valueSkeletonHeight - loadedHeight)).toBeLessThanOrEqual(1)

  await page.getByTestId('mode-loaded').click()
  await expect(box).toHaveAttribute('aria-busy', 'false')
  expect(
    Math.abs((await stableHeight(page, box)) - loadedHeight),
  ).toBeLessThanOrEqual(1)
})

test('server table sorts, paginates, selects rows and shows row clicks', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByTestId('tab-server').click()

  const demo = page.locator(SERVER)
  await expect(demo.locator('table')).toBeVisible()

  const rows = demo.locator('tbody tr')
  const paginationSummary = demo.locator('p.text-sm.text-muted.tabular-nums')
  const state = page.getByTestId('server-state')

  await expect(rows).toHaveCount(8)
  await expect(paginationSummary).toHaveText('Showing 1–8 of 23')
  await expect(state).toHaveText('sort none · page 1')
  await expect(rows.first().locator('td').nth(1)).toHaveText('Maya Patel')

  // Pinned columns stay pinned in server mode too.
  await expect(
    serverHeaders(page).filter({ hasText: 'User' }).first(),
  ).toHaveAttribute('data-pinned', 'left')
  await expect(
    serverHeaders(page).filter({ hasText: 'Score' }).first(),
  ).toHaveAttribute('data-pinned', 'right')

  const sourceSignature = await demo.getAttribute('data-source-signature')
  expect(sourceSignature).toContain('user-01')
  expect(sourceSignature).toContain('user-23')

  // Server-side sorting changes the rendered page through server state.
  await serverHeaders(page)
    .filter({ hasText: 'User' })
    .first()
    .locator('button')
    .filter({ hasText: 'User' })
    .click()
  await expect(state).toHaveText('sort name asc · page 1')
  await expect(rows.first().locator('td').nth(1)).toHaveText('Alice Rivera')
  await expect(rows).toHaveCount(8)
  await expect(paginationSummary).toHaveText('Showing 1–8 of 23')
  await expect(demo).toHaveAttribute('data-source-signature', sourceSignature ?? '')

  await serverHeaders(page)
    .filter({ hasText: 'User' })
    .first()
    .locator('button')
    .filter({ hasText: 'User' })
    .click()
  await expect(state).toHaveText('sort name desc · page 1')
  await expect(rows.first().locator('td').nth(1)).not.toHaveText('Alice Rivera')

  // Server-side pagination asks the parent for the next slice.
  await demo.getByRole('button', { name: 'Next page' }).click()
  await expect(state).toHaveText('sort name desc · page 2')
  await expect(paginationSummary).toHaveText('Showing 9–16 of 23')
  await expect(rows).toHaveCount(8)
  await expect(rows.first().locator('td').nth(1)).not.toHaveText('Alice Rivera')
  await expect(demo).toHaveAttribute('data-source-signature', sourceSignature ?? '')

  const firstPageFirstName = await rows.first().locator('td').nth(1).innerText()

  // Selection toggles update the toolbar bulk counter and clear button.
  const selectionCount = page.getByTestId('selection-count')
  const clearButton = page.getByTestId('clear-selection')
  await expect(selectionCount).toHaveText('0 selected')
  await expect(clearButton).toBeDisabled()

  await demo.getByRole('checkbox', { name: 'Select row' }).first().click()
  await expect(selectionCount).toHaveText('1 selected')
  await expect(clearButton).toBeEnabled()

  await demo.getByRole('checkbox', { name: 'Select row' }).nth(1).click()
  await expect(selectionCount).toHaveText('2 selected')

  const selectedRows = demo.locator('tbody tr[data-selected="true"]')
  await expect(selectedRows).toHaveCount(2)
  const selectedRow = selectedRows.first()
  const unselectedRow = demo
    .locator('tbody tr[data-selected="false"]')
    .first()
  const cellBackground = (row: Locator, index: number): Promise<string> =>
    row
      .locator('td')
      .nth(index)
      .evaluate((element) => getComputedStyle(element).backgroundColor)
  const headerBackground = (index: number): Promise<string> =>
    serverHeaders(page)
      .nth(index)
      .evaluate((element) => getComputedStyle(element).backgroundColor)
  const pinnedIndexes = [0, 1, 6]
  const unpinnedIndexes = [2, 3]

  // Pinned select, User, Score plus unpinned Email and Team cells all tint.
  for (const index of [...pinnedIndexes, ...unpinnedIndexes]) {
    const selectedBg = await cellBackground(selectedRow, index)
    const unselectedBg = await cellBackground(unselectedRow, index)
    expect(selectedBg).not.toBe(unselectedBg)
    expect(selectedBg).not.toBe('rgba(0, 0, 0, 0)')
  }

  // Pinned selected and unselected cells plus their headers stay opaque.
  for (const index of pinnedIndexes) {
    expect(
      parseColorAlpha(await cellBackground(selectedRow, index)),
    ).toBeGreaterThanOrEqual(1)
    expect(
      parseColorAlpha(await cellBackground(unselectedRow, index)),
    ).toBeGreaterThanOrEqual(1)
    expect(parseColorAlpha(await headerBackground(index))).toBeGreaterThanOrEqual(
      1,
    )
  }

  // The selected pinned User cell mixes primary rather than showing plain bg.
  const selectedUserBg = await cellBackground(selectedRow, 1)
  expect(selectedUserBg).not.toBe(await cellBackground(unselectedRow, 1))
  expect(selectedUserBg).not.toBe(await headerBackground(1))
  expect(parseColorAlpha(selectedUserBg)).toBeGreaterThanOrEqual(1)

  await expect(page.getByTestId('row-click-status')).toHaveText(
    'No row clicked',
  )

  await clearButton.click()
  await expect(selectionCount).toHaveText('0 selected')
  await expect(clearButton).toBeDisabled()

  await demo.getByRole('checkbox', { name: 'Select all' }).click()
  await expect(selectionCount).toHaveText('8 selected')

  await clearButton.click()
  await expect(selectionCount).toHaveText('0 selected')

  // Clicking a row reports it without toggling the row checkbox.
  const firstRow = rows.first()
  await firstRow.locator('td').nth(1).click()
  await expect(page.getByTestId('row-click-status')).toHaveText(
    `Last click: ${firstPageFirstName}`,
  )
})

test('select cell checkbox stays opaque and high-contrast above hover overlay', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByTestId('tab-server').click()

  const demo = page.locator(SERVER)
  await expect(demo.locator('table')).toBeVisible()

  for (const dark of [false, true]) {
    if (dark) {
      await page.getByTestId('theme-toggle').click()
    }

    const cell = demo.locator('tbody tr td:first-child').first()
    const selectCell = cell.locator('[data-select-cell]')
    const checkbox = cell.locator('[role="checkbox"]')
    await expect(checkbox).toBeVisible()
    await page.mouse.move(4, 4)
    await expect
      .poll(() =>
        checkbox.evaluate(
          (element) =>
            element
              .getAnimations()
              .filter((animation) => animation.playState === 'running')
              .length,
        ),
      )
      .toBe(0)

    const wrapperStyle = await selectCell.evaluate((element) => {
      const style = getComputedStyle(element)

      return {
        position: style.position,
        zIndex: Number(style.zIndex),
      }
    })
    expect(wrapperStyle.position).toBe('relative')
    expect(wrapperStyle.zIndex).toBeGreaterThanOrEqual(1)

    const backgroundColor = await checkbox.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    )
    expect(parseColorAlpha(backgroundColor)).toBe(1)
    expect(backgroundColor).not.toBe('rgba(0, 0, 0, 0)')

    const beforeShadow = await checkbox.evaluate(
      (element) => getComputedStyle(element).boxShadow,
    )
    const beforeRing = insetRingColor(beforeShadow)
    expect(beforeRing).not.toBeNull()

    if (beforeRing === null) {
      throw new Error('Expected an inset ring on the unchecked checkbox')
    }

    expect(beforeRing).not.toContain('oklch(0.372')

    const box = await cell.boundingBox()
    expect(box).not.toBeNull()

    if (box === null) {
      throw new Error('Expected a measurable select cell')
    }

    await page.mouse.move(box.x + 3, box.y + 3)
    await expect
      .poll(async () => {
        const shadow = await checkbox.evaluate(
          (element) => getComputedStyle(element).boxShadow,
        )
        const ring = insetRingColor(shadow) ?? ''

        return parseColorAlpha(ring)
      })
      .toBeGreaterThan(parseColorAlpha(beforeRing))

    const afterShadow = await checkbox.evaluate(
      (element) => getComputedStyle(element).boxShadow,
    )
    const afterRing = insetRingColor(afterShadow)
    expect(afterShadow).not.toBe(beforeShadow)
    expect(afterRing).not.toBeNull()

    if (afterRing === null) {
      throw new Error('Expected an inset ring after hovering the cell')
    }

    expect(afterRing).not.toContain('oklch(0.372')
    expect(parseColorAlpha(afterRing)).toBeGreaterThan(
      parseColorAlpha(beforeRing),
    )
  }
})

test('crosshair hover, fit-to-window and scroll cues respond in the browser', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()

  const box = analyticsBox(page)
  const bounds = await box.boundingBox()
  expect(bounds).not.toBeNull()
  expect((bounds?.height ?? 0)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerHeight),
  )

  const scroller = page.locator(`${ANALYTICS} div.overflow-auto`).first()
  await expect(scroller).toHaveCount(1)
  const maxHeight = await scroller.evaluate(
    (element) => (element as HTMLElement).style.maxHeight,
  )
  expect(maxHeight).toMatch(/^\d+px$/)

  // The table has more rows than fit, so a lower-edge scroll cue is shown.
  const visibleDownCues = await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="analytics-demo"] div')].filter(
      (element) =>
        element.className.includes('from-black/10') &&
        element.className.includes('opacity-100'),
    ).length,
  )
  expect(visibleDownCues).toBeGreaterThan(0)

  const rows = dataRows(page)
  const targetCell = rows.nth(0).locator('td').nth(2)
  await targetCell.hover()

  const hasClass = async (locator: Locator, token: string): Promise<boolean> =>
    locator.evaluate((element, value) => element.className.includes(value), token)

  await expect
    .poll(() => hasClass(targetCell, 'before:bg-inverted/20'))
    .toBe(true)
  expect(await hasClass(rows.nth(0).locator('td').nth(1), 'before:bg-inverted/10')).toBe(true)
  expect(await hasClass(rows.nth(1).locator('td').nth(2), 'before:bg-inverted/10')).toBe(true)

  await page.mouse.move(4, 4)
  await expect
    .poll(() => hasClass(targetCell, 'before:bg-inverted/20'))
    .toBe(false)
})

test('fitted table leaves no vertical document overflow at 1280x840', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 840 })
  await page.goto('/')
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()

  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollHeight - window.innerHeight,
      ),
    )
    .toBeLessThanOrEqual(0)

  const overflow = await page.evaluate(
    () => document.documentElement.scrollHeight - window.innerHeight,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

test('Columns dropdown paints above the sticky header in normal and fullscreen mode', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()

  const assertMenuOnTop = async (): Promise<void> => {
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    await expect
      .poll(() =>
        menu.evaluate((element) => {
          const style = getComputedStyle(element)
          const running = element
            .getAnimations({ subtree: true })
            .filter((animation) => animation.playState === 'running')
            .map((animation) => (animation as CSSAnimation).animationName ?? '')

          return {
            opacity: style.opacity,
            scaleInRunning: running.some((name) => name.includes('scale-in')),
          }
        }),
      )
      .toEqual({ opacity: '1', scaleInRunning: false })

    const firstItem = menu
      .locator('[role="menuitemcheckbox"], [role="menuitem"]')
      .first()
    const box = await firstItem.boundingBox()
    expect(box).not.toBeNull()

    if (box === null) {
      return
    }

    const top = await page.evaluate(
      ({ x, y }) => {
        const element = document.elementFromPoint(x, y)
        return {
          inMenu: element?.closest('[role="menu"]') !== null,
          inTableHeader: element?.closest('thead, th') !== null,
        }
      },
      { x: box.x + 20, y: box.y + 12 },
    )

    expect(top.inMenu).toBe(true)
    expect(top.inTableHeader).toBe(false)
  }

  await page.getByRole('button', { name: 'Columns', exact: true }).click()
  await assertMenuOnTop()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)

  await page.getByRole('button', { name: 'Full screen' }).click()
  await expect(
    page.getByRole('button', { name: 'Exit full screen' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Columns', exact: true }).click()
  await assertMenuOnTop()

  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(
    page.getByRole('button', { name: 'Full screen' }),
  ).toBeVisible()

  // Server Table in dark mode and Russian with a selected row.
  await page.getByTestId('tab-server').click()
  const server = page.locator(SERVER)
  await expect(server.locator('table')).toBeVisible()
  await page.getByTestId('theme-toggle').click()
  await selectLocale(page, 'Русский (RU)')
  await server.getByRole('checkbox', { name: 'Выбрать строку' }).first().click()
  await expect(page.getByTestId('selection-count')).toHaveText('1 selected')
  await expect(server.locator('tbody tr[data-selected="true"]')).toHaveCount(1)

  await page.getByRole('button', { name: 'Колонки', exact: true }).click()
  await assertMenuOnTop()
})

test('playground loads icons offline without requests to api.iconify.design', async ({
  page,
}) => {
  const iconRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('api.iconify.design')) {
      iconRequests.push(request.url())
    }
  })

  await page.goto('/')
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()
  await expect
    .poll(() => page.locator(`${ANALYTICS} .iconify`).count())
    .toBeGreaterThan(0)

  await page.getByTestId('tab-server').click()
  await expect(page.locator(`${SERVER} table`)).toBeVisible()
  await selectLocale(page, 'Русский (RU)')
  await selectLocale(page, 'English (EN)')
  await page.getByTestId('theme-toggle').click()
  await page.getByTestId('theme-toggle').click()
  await page.getByTestId('tab-analytics').click()
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()
  await page.waitForTimeout(300)

  expect(iconRequests).toEqual([])
})

test('theme toggle switches the dark class and language menu translates table chrome', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator(`${ANALYTICS} table`)).toBeVisible()

  expect(
    await page.evaluate(() => document.documentElement.classList.contains('dark')),
  ).toBe(false)

  await page.getByTestId('theme-toggle').click()
  expect(
    await page.evaluate(() => document.documentElement.classList.contains('dark')),
  ).toBe(true)

  // Verify the language menu offers all 11 built-in languages.
  await page.getByTestId('locale-menu').click()
  const menu = page.getByRole('menu')
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('menuitemcheckbox')).toHaveCount(11)
  await menu.getByRole('menuitemcheckbox', { name: 'Українська (UK)' }).click()

  await expect(
    page.getByRole('button', { name: 'Колонки', exact: true }),
  ).toBeVisible()
  await expect(
    page.locator('[role="group"][aria-label="Теплова карта"]'),
  ).toBeVisible()
  await expect(
    page.getByRole('switch', { name: 'Теплова карта' }),
  ).toBeVisible()

  await selectLocale(page, 'Русский (RU)')

  await expect(
    page.getByRole('button', { name: 'Колонки', exact: true }),
  ).toBeVisible()
  await expect(
    page.locator('[role="group"][aria-label="Тепловая карта"]'),
  ).toBeVisible()
  await expect(
    page.getByRole('switch', { name: 'Тепловая карта' }),
  ).toBeVisible()

  await selectLocale(page, 'Deutsch (DE)')
  await expect(
    page.getByRole('button', { name: 'Spalten', exact: true }),
  ).toBeVisible()
  await expect(
    page.locator('[role="group"][aria-label="Heatmap"]'),
  ).toBeVisible()

  await selectLocale(page, 'English (EN)')
  await expect(
    page.getByRole('button', { name: 'Columns', exact: true }),
  ).toBeVisible()
  await expect(
    page.locator('[role="group"][aria-label="Heat map"]'),
  ).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Heat map' })).toBeVisible()

  await page.getByTestId('theme-toggle').click()
  expect(
    await page.evaluate(() => document.documentElement.classList.contains('dark')),
  ).toBe(false)
})
