# Plan 01 Acceptance Checklist

Verify every item below during Task 07 and Task 08 before merging `dev` to
`main`. Record exact command outputs, environment versions, and date.

## Environment

- Node: pending (recorded in Task 08)
- npm: pending (recorded in Task 08)
- Release SHA: pending (recorded in Task 08)

## Critical user journeys

| Pass | CUJ | Expected result |
| --- | --- | --- |
| [ ] | CUJ 1 · Column reorder (DnD) | Dragging an unpinned header previews shifts, blocks drops on pinned columns with locked hatching, animates FLIP on drop, and persists order across reload. |
| [ ] | CUJ 2 · Column resize & auto-fit | Right-edge drag resizes within 48–640 px and persists; double-click or menu "Fit width" resets to content sizing. |
| [ ] | CUJ 3 · Pin / hide / reset layout | Pin start/end/unpin keep columns sticky and opaque; Columns menu toggles visibility and total row, shows all, and resets layout. |
| [ ] | CUJ 4 · Column filters & total row | Filter menu opens chip popover without closing immediately; text/number/percent filters narrow rows and recompute pinned total row. |
| [ ] | CUJ 5 · Heatmap & legend | Share (`positive`/`negative`/`neutral`) and rank columns tint properly; global switch, tone swatches, and per-column toggle hide tint while keeping numbers visible. |
| [ ] | CUJ 6 · Crosshair, scroll cues & fit height | Row/column veil and intersection ring track pointer, suppress during drag/resize; edge dividers/shades appear only on hidden overflow; height fits container. |
| [ ] | CUJ 7 · In-page fullscreen | Expands over tab keeping state mounted; Esc dismisses open menus/popovers first, then exits fullscreen and restores focus. |
| [ ] | CUJ 8 · CLS-free skeletons | Skeleton and loaded tables have identical bounding-box height (zero vertical shift). |
| [ ] | CUJ 9 · Server mode, pagination & selection | Server mode emits sort/page changes without local mutation; selection checkbox column pins left, cannot move, and drives toolbar bulk counter. |

## Build, hygiene & packaging gates

- [ ] `npm run typecheck` passes with zero errors.
- [ ] `npm run lint` passes with zero errors.
- [ ] `npm test` passes all core and Nuxt UI suites.
- [ ] `npm run build` produces `dist/index.js`, `dist/core/index.js`, `dist/nuxt-ui/index.js`, `.d.ts` files, and raw `dist/styles.css`.
- [ ] `npm run test:e2e` passes all Playwright tests in headless Chromium.
- [ ] `https://vue-tables.test` (Laravel Valet HTTPS proxy to `http://127.0.0.1:5179`) renders both demos cleanly inside Orca's built-in browser (`orca browser`) with zero console errors and reviewed screenshots.
- [ ] `npm pack --dry-run` contains only `package.json`, `README.md`, `LICENSE`, and `dist/**`.
- [ ] Isolated consumer tarball smoke test installs cleanly and passes `tsc --noEmit` across all four subpath exports.
- [ ] Open-source privacy gate: zero secrets, tokens, `.env` values, personal emails, SSH key paths, local workstation paths, or private repository/domain references in tracked files or git history (`git log --all -p`).
- [ ] `git remote -v` shows `git@github.com:rwal127/vue-tables.git` and commit history uses the expected open-source author.
