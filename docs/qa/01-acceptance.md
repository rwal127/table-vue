# Plan 01 Acceptance Checklist

Verified 2026-12-29 on `main` / `dev` for release `vue-tables@0.1.0`.

## Environment

| Item | Value |
| --- | --- |
| Node | `v26.12.0` |
| npm | `11.20.0` |
| Branch | `main` (synced with `dev`) |
| Release | `vue-tables@0.1.0` |
| Browser | Playwright `@playwright/test` 1.66, headless Chromium |
| Date | 2026-12-29 |

## Critical user journeys

| Pass | CUJ | Expected result | Verified by |
| --- | --- | --- | --- |
| [x] | CUJ 1 · Column reorder (DnD) | Dragging an unpinned header previews shifts, blocks drops on pinned columns with locked hatching, animates FLIP on drop, and persists order across reload. | Playwright: `column drag reorder persists across reload while pinned stays locked`; Vitest `useColumnDrag` suite |
| [x] | CUJ 2 · Column resize & auto-fit | Right-edge drag resizes within 48–640 px and persists; double-click or menu "Fit width" resets to content sizing. | Playwright: `column resize drag changes width and double-click resets it`; Vitest `useColumnResize` suite |
| [x] | CUJ 3 · Pin / hide / reset layout | Pin start/end/unpin keep columns sticky and opaque; Columns menu toggles visibility and total row, shows all, and resets layout. | Playwright: `pin left, pin right, unpin and Columns menu controls work`; Vitest `useDataTable` suite |
| [x] | CUJ 4 · Column filters & total row | Filter menu opens chip popover without closing immediately; text/number/percent filters narrow rows and recompute pinned total row. | Playwright: `client column filter narrows rows and recomputes the pinned total`; Vitest `useColumnFilters` suite |
| [x] | CUJ 5 · Heatmap & legend | Share (`positive`/`negative`/`neutral`) and rank columns tint properly; global switch, tone swatches, and per-column toggle hide tint while keeping numbers visible. | Playwright: `heatmaps render share and rank cells, pinned total and legend toggles`; Vitest `heatStep` and `heatCell` suites |
| [x] | CUJ 6 · Crosshair, scroll cues & fit height | Row/column veil and intersection ring track pointer, suppress during drag/resize; edge dividers/shades appear only on hidden overflow; height fits container. | Playwright: `crosshair hover, fit-to-window and scroll cues respond in the browser`; Vitest `useCrosshairHover`, `useScrollCues`, `useFitToWindow` suites |
| [x] | CUJ 7 · In-page fullscreen | Expands over tab keeping state mounted; Esc dismisses open menus/popovers first, then exits fullscreen and restores focus. | Playwright: `in-page fullscreen opens with header slots, closes on Escape and restores focus`; Vitest `InPageFullscreen` suite |
| [x] | CUJ 8 · CLS-free skeletons | Skeleton and loaded tables have identical bounding-box height (zero vertical shift). | Playwright: `skeletons keep the exact table height with zero vertical CLS` |
| [x] | CUJ 9 · Server mode, pagination & selection | Server mode emits sort/page changes without local mutation; selection checkbox column pins left, cannot move, and drives toolbar bulk counter. | Playwright: `server table sorts, paginates, selects rows and shows row clicks`; Vitest `useDataTable` and `DataTable` suites |

Cross-cutting Playwright check also passed: `theme toggle switches the dark class
and locale switch translates table chrome`.

## Build, hygiene & packaging gates

- [x] `npm run typecheck` passes with zero errors — `vue-tsc --noEmit` exit 0.
- [x] `npm run lint` passes with zero errors — `eslint .` exit 0.
- [x] `npm test` passes all core and Nuxt UI suites — Vitest `5.1.2`: 21 test
      files passed, 177 tests passed, 1.32 s.
- [x] `npm run build` produces `dist/index.js`, `dist/core/index.js`,
      `dist/nuxt-ui/index.js`, `.d.ts` files, and raw `dist/styles.css` — Vite
      `8.4.6` built 34 modules in 2.13 s: `dist/index.js` 1.91 kB,
      `dist/core/index.js` 0.76 kB, `dist/nuxt-ui/index.js` 0.22 kB, shared
      chunks 44.49 kB and 58.76 kB, declarations emitted, `dist/styles.css`
      2.5 kB.
- [x] `npm run test:e2e` passes all Playwright tests in headless Chromium — 10
      passed (4.5 s, 5 workers) covering all nine CUJs plus theme/locale toggle.
- [x] `https://vue-tables.test` (Laravel Valet HTTPS proxy to
      `http://127.0.0.1:5179`) renders both demos cleanly inside Orca's
      built-in browser (`orca browser`) with zero console errors and reviewed
      screenshots — verified by the coordinator after the Task 07 merge
      (commit `f4ff5c9`).
- [x] `npm pack --dry-run` contains only `package.json`, `README.md`,
      `LICENSE`, and `dist/**` — 37 files total (`LICENSE`, `README.md`,
      `package.json`, 34 `dist/**`); zero `playground/`, `docs/`, or `tests/`
      entries; 100.8 kB packed (100,835 bytes), 366.3 kB unpacked (366,283
      bytes), shasum `20406cb787fb5e3a66f8327af7566966bb3eb85f`.
- [x] Isolated consumer tarball smoke test installs cleanly and passes
      `tsc --noEmit` across all four subpath exports — packed tarball installed
      into a temp project outside the repo (`mktemp -d`) with `vue`,
      `@tanstack/vue-table`, `@vueuse/core`, `@nuxt/ui`, `typescript`, and
      `vue-tsc`; `check.ts` imported runtime symbols and types from
      `vue-tables`, `vue-tables/core`, and `vue-tables/nuxt-ui`;
      `vue-tables/styles.css` resolved to `node_modules/vue-tables/dist/styles.css`
      with all tokens and `@utility` rules present; `npx tsc --noEmit` exit 0
      and `npx vue-tsc --noEmit` exit 0 (strict, `skipLibCheck: false`); temp
      directory removed completely. No export defect found, so `package.json`
      and `vite.config.ts` were not modified.
- [x] Open-source privacy gate (tracked files) — the Task 08 privacy grep
      across tracked files (excluding `package-lock.json`) returned zero matches
      (exit 1). All modified files use only generic, domain-neutral content.
- [x] Open-source privacy gate (git history) — unpushed local history was
      rebuilt cleanly and verified with zero matches across all commit diffs
      and messages (`git log --all -p --format="%H %s%n%b" -- ':!package-lock.json'`).
- [x] `git remote -v` shows `git@github.com:rwal127/vue-tables.git` for fetch and
      push; commits use the configured `rwal127` author identity. No push
      occurred.
