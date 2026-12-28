# 00 — Overview

## Purpose

`vue-tables` is a reusable Vue 3 data table npm package inspired by
`shadcn-table`. It gives Vue 3 applications spreadsheet-grade table ergonomics —
draggable, resizable, pinnable, hideable columns persisted per browser; share
and rank heatmaps with an interactive legend; client column filters with a
pinned recomputed total row; crosshair hover; frozen-pane scroll cues;
window-fitted height; in-page fullscreen; CLS-free loading skeletons; row
selection; and client or server pagination and sorting — with zero host-app
coupling.

```
 Consumer Vue 3 App (Nuxt UI v4)        Future Consumer (shadcn-vue / Reka UI)
       │         │         │                         │
       ▼         ▼         ▼                         ▼ (Plan 02+)
 ┌───────────┐ ┌────────────────────┐       ┌─────────────────────┐
 │/styles.css│ │    /nuxt-ui        │       │   /shadcn (stub)    │
 │heat tokens│ │DataTable, Toolbar, │       │Reka UI adapter      │
 │stripes    │ │HeaderCell, Legend, │       └──────────┬──────────┘
 └───────────┘ │Filters, Pagination,│                  │
               │InPageFullscreen,   │                  │
               │heatCell helpers    │                  │
               └─────────┬──────────┘                  │
                         │                             │
                         ▼                             ▼
               ┌──────────────────────────────────────────────────┐
               │                    /core                         │
               │ @tanstack/vue-table + pure utils + composables   │
               │ tableLayout, heatStep, columnFilter, i18n (EN/RU)│
               └──────────────────────────────────────────────────┘
                                        ▲
                                        │
                          ┌─────────────┴─────────────┐
                          │  playground/ (dev only)   │
                          │  Vite demo + Playwright   │
                          └───────────────────────────┘
```

## Subpath surfaces

1. **`vue-tables/core`** — UI-agnostic types, pure utilities (`tableLayout`,
   `heatStep`, `columnFilter`), built-in EN/RU i18n messages, and Vue 3
   composables including the headless `useDataTable` orchestrator built on
   `@tanstack/vue-table`. Requires no `@nuxt/ui` installation.
2. **`vue-tables/nuxt-ui`** — Focused Nuxt UI v4 SFC components composed into
   `DataTable.vue`, plus `heatCell` and `useHeatColumns` helpers.
3. **`vue-tables/styles.css`** — Raw CSS custom properties (`--vt-heat-*` with
   `--heat-*` compatibility aliases) and Tailwind v4 `@utility` definitions
   (`locked-stripes`, `locked-stripes-soft`).
4. **`vue-tables`** — Convenience top-level barrel re-exporting public core
   and adapter symbols.

## Decisions

| # | Decision | Date | Summary |
| --- | --- | --- | --- |
| D1 | Package name | 2026-12-28 | Unscoped npm package name `vue-tables`. |
| D2 | Layered architecture | 2026-12-28 | Single package with subpath exports: UI-agnostic `/core`, Nuxt UI v4 adapter `/nuxt-ui` (`@nuxt/ui` marked optional peer dependency), and `/styles.css`. Keeps a future `/shadcn` (Reka UI) adapter trivial to add. |
| D3 | Phased scope | 2026-12-28 | Plan 01 delivers the core table feature set (heatmaps, layout persistence, column filters, pinned total, scroll cues, crosshair hover, fullscreen, skeletons, client/server mode, pagination, and selection). Plan 02 adds extra `shadcn-table` features (virtualization, expanding, editing, density, grouping, faceted filters, Reka adapter). |
| D4 | Distribution | 2026-12-28 | Standard npm package (ESM + `.d.ts` + raw CSS tokens) verified with an internal Vite `playground/` excluded from the published tarball via `"files"`. |
| D5 | Package manager | 2026-12-28 | `npm` (`node v26.12.0`, `npm 11.20.0`; `pnpm` is not installed locally). |
| D6 | Built-in i18n | 2026-12-28 | Ships zero-dependency EN and RU dictionaries with `:param` interpolation and Vue `provide`/`inject` overrides (`provideTableI18n`) so consumers do not need an external i18n library. |
| D7 | CSS token prefix | 2026-12-28 | Defines `--vt-heat-1..4`, `--vt-heat-neutral`, `--vt-heat-text` in `:root` and `.dark`, and aliases `--heat-*` to `var(--vt-heat-*)` for drop-in compatibility. Ships raw CSS so Tailwind v4 expands `@utility` rules in consumer builds. |
| D8 | Domain neutrality | 2026-12-28 | All code, demos, docs, and tests stay strictly generic and open-source safe with zero private/host-app references. |
| D9 | Git remote & privacy | 2026-12-28 | Public open-source repository `git@github.com:rwal127/vue-tables.git`; every commit passes a privacy audit before release, and no automatic push occurs unless requested. |
| D10 | Orchestration model | 2026-12-28 | Antigravity acts as Coordinator (planning, SDD docs, review, verification, merges). OpenCode (`opencode-go/deepseek-v4.1-flash`) acts as Implementor via Orca orchestration across ordered tasks with strict file allowlists. |
| D11 | Local debug server | 2026-12-28 | Laravel Valet HTTPS proxy `https://vue-tables.test` -> Vite playground `http://127.0.0.1:5179`, visually inspected and verified inside Orca's built-in browser (`orca browser`). |

## Non-goals (Plan 01)

- No migration of external host applications during Plan 01.
- No Reka UI / `shadcn-vue` adapter or copy-paste CLI registry yet (Plan 02).
- No row/column virtualization, row expansion, grouping/aggregation, inline or
  modal editing, or density toggle yet (Plan 02).
- No Storybook deployment yet (local Vite `playground/` serves visual QA and
  Playwright E2E).
- No automatic publishing to npm or pushing to GitHub.

## Glossary

- **Core** — UI-agnostic layer (`vue-tables/core`) holding types, pure layout/
  heatmap/filter utilities, i18n dictionaries, and Vue 3 composables.
- **Adapter** — UI-framework presentation layer (Plan 01: `vue-tables/nuxt-ui`)
  consuming Core.
- **Share heat column** — Heatmap column colored by a 0–100 percentage split
  into four 25-point steps, flipped for `negative` polarity and grey for
  `neutral` polarity.
- **Rank heat column** — Heatmap column with no natural 0–100 scale, colored by
  where each non-zero row value ranks among all rows in that column.
- **Pinned total row** — Summary row kept sticky directly below the header at
  the header's measured height; recomputed from filtered rows when client
  column filters are active.
- **Scroll cues** — Thin frozen-pane divider lines and faint edge shades shown
  only on edges that have hidden overflow content behind them.
- **Crosshair hover** — Hue-neutral translucent veil highlighting the hovered
  row and column, intensified at the intersection cell, suppressed during drag
  and resize.
- **CLS-free skeleton** — Loading state that preserves toolbar, headers, row
  count, and fitted height while swapping cell values with matching-height
  skeleton bars or tiles.

## Document map

| File | Subject |
| --- | --- |
| `docs/overview/00-overview.md` | This file: purpose, architecture, decisions, glossary |
| [../plans/00-list.md](../plans/00-list.md) | Index of design plans |
| [../plans/01-vue-tables-core-and-nuxt-ui.md](../plans/01-vue-tables-core-and-nuxt-ui.md) | Active EGM plan (Tasks 02–08, file allowlists) |
| [../plans/02-shadcn-table-advanced-features.md](../plans/02-shadcn-table-advanced-features.md) | Future plan stub (advanced `shadcn-table` parity & Reka adapter) |
| [../progress/00-agent-prompt.md](../progress/00-agent-prompt.md) | Worker execution guide |
| [../progress/01-roadmap.md](../progress/01-roadmap.md) | Checklist, release status, spec amendments log |
| [../api/00-overview.md](../api/00-overview.md) | Public package API contract |
| [../qa/01-acceptance.md](../qa/01-acceptance.md) | CUJ & packaging acceptance checklist |

## Reading order

1. `AGENTS.md` — hard rules and commands.
2. `docs/overview/00-overview.md` — architecture and decisions.
3. `docs/plans/01-vue-tables-core-and-nuxt-ui.md` — active design and file allowlists.
4. `docs/progress/00-agent-prompt.md` and the assigned task brief `docs/progress/NN-*.md`.
