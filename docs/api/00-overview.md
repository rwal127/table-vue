# Public API Overview — `vue-tables`

Package name: `vue-tables` (`0.1.0`, ESM, MIT).
Status: Planned (finalized with verified exports in Task 08).

## Subpath exports

| Import | Dependencies required | Exports |
| --- | --- | --- |
| `vue-tables` | `vue`, `@tanstack/vue-table`, `@vueuse/core`, `@nuxt/ui` | Re-exports `vue-tables/core` and `vue-tables/nuxt-ui` |
| `vue-tables/core` | `vue`, `@tanstack/vue-table`, `@vueuse/core` | Core types, `tableLayout` utils, `heatStep` utils, `columnFilter` utils, EN/RU i18n messages, and 9 composables (`useTableLayout`, `useColumnDrag`, `useColumnResize`, `useColumnFilters`, `useScrollCues`, `useFitToWindow`, `useCrosshairHover`, `useTableI18n`, `useDataTable`) |
| `vue-tables/nuxt-ui` | `vue`, `@tanstack/vue-table`, `@vueuse/core`, `@nuxt/ui` v4 | `DataTable`, `TableToolbar`, `TableHeaderCell`, `TableColumnFilters`, `TableHeatLegend`, `TablePagination`, `InPageFullscreen`, `heatCell`, `useHeatColumns` |
| `vue-tables/styles.css` | Tailwind CSS 4 (for `@utility`) | `:root` & `.dark` `--vt-heat-*` tokens (with `--heat-*` aliases) and `@utility locked-stripes` / `locked-stripes-soft` |

## Internationalization

- Built-in locales: `'en'` (default) and `'ru'`.
- Override globally via `provideTableI18n({ locale, messages })` or per
  `DataTable` instance via the `locale` / `messages` options if provided in
  Plan 01.
- Missing keys in partial message overrides fall back to the active locale's
  built-in dictionary.

## Styling tokens

| Token | Role | Compatibility alias |
| --- | --- | --- |
| `--vt-heat-1` | Lowest / worst step tint (red) | `--heat-1` |
| `--vt-heat-2` | Low-mid step tint (orange) | `--heat-2` |
| `--vt-heat-3` | High-mid step tint (yellow) | `--heat-3` |
| `--vt-heat-4` | Highest / best step tint (green) | `--heat-4` |
| `--vt-heat-neutral` | Neutral polarity cell tint (grey) | `--heat-neutral` |
| `--vt-heat-text` | Foreground text color on tinted heat cells | `--heat-text` |

See [Plan 01](../plans/01-vue-tables-core-and-nuxt-ui.md#datatablevue-public-contract)
for full `DataTable` props, models, emits, and slots.
