# 03 — Core Pure Utilities, Types & i18n

## Context

Extract and generalize the pure, framework-agnostic table types, layout math,
heatmap math, column filter matching, and built-in EN/RU messages into
`src/core/`.

**Read first:** [Plan 01 — Core Utilities & Types](../plans/01-vue-tables-core-and-nuxt-ui.md#core-utilities--types-srccore),
[Plan 01 — Task 03 allowlist](../plans/01-vue-tables-core-and-nuxt-ui.md#task-03--core-pure-utilities-types--i18n-feature03-core-utils).

## Concept

- Pure TypeScript modules under `src/core/` with zero `@nuxt/ui`, DOM-library,
  or host-application domain dependencies.
- `types/table.ts` defines generic row/column/mode/sort/pagination/cell-context
  contracts shared by composables and adapters.
- `utils/tableLayout.ts` handles exception-safe browser storage reads/writes,
  column order merging, drag move, pin updates, width clamping (48–640 px), slot
  hit-testing, and header preview shift math.
- `utils/heatStep.ts` handles 4-step percentage bucketing, `positive` /
  `negative` / `neutral` polarity mapping, CSS variable lookup (`--vt-heat-N`
  with `--heat-N` fallback), range labels, and zero-excluded tie-averaged count
  ranking.
- `utils/columnFilter.ts` handles text substring and numeric/percent range
  matching with comma-decimal tolerance.
- `i18n/messages.ts` provides complete EN and RU dictionaries with `:param`
  interpolation.

## Contract

- Zero imports from `@nuxt/ui`, `vue` SFCs, or app-specific aliases.
- `TableRowBase` requires `key: string` and allows optional `isTotal?: boolean`.
- `HeatPolarity` is `'positive' | 'negative' | 'neutral'`.
- `enMessages` and `ruMessages` share identical keys matching `TableMessages`.
- `src/core/index.ts` exports all Task 03 types, utils, and i18n symbols.

## Acceptance criteria

- [x] Ported and expanded Vitest tests cover `tableLayout`, `heatStep`,
      `columnFilter`, and `i18n` (key parity + interpolation + edge cases).
- [x] `npm run quality` passes (`typecheck`, `lint`, `test`, `build`).
- [x] No host-app or domain-specific types or labels exist in `src/core/`.
- [x] Only files listed in Plan 01's Task 03 allowlist are touched.
