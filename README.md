# vue-tables

Reusable Vue 3 data table components and composables with heatmaps, pinned
totals, column layout persistence, column filters, crosshair hover, frozen-pane
scroll cues, window-fitted height, in-page fullscreen, and CLS-free loading
skeletons.

## Subpath exports

| Subpath | Purpose |
| --- | --- |
| `vue-tables` | Convenience barrel re-exporting public core and adapter symbols |
| `vue-tables/core` | UI-agnostic types, utilities, i18n messages, and composables |
| `vue-tables/nuxt-ui` | Nuxt UI v4 adapter components and heatmap helpers |
| `vue-tables/styles.css` | Raw `--vt-heat-*` tokens, `--heat-*` aliases, and Tailwind v4 `@utility` classes |

`@nuxt/ui` is an optional peer dependency: install it only when using the
`vue-tables/nuxt-ui` subpath.

## Development

```bash
npm install
npm run quality
```

`npm run quality` runs typecheck, lint, tests, and the library build.

## Status

Initial package scaffold. Full documentation and usage guides are finalized in
the release QA task.
