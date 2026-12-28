# 02 — Bootstrap & Build Pipeline

## Context

Create the `vue-tables` npm package scaffold, strict TypeScript configs, Vite
multi-entry library build, Vitest test runner, ESLint flat config, raw CSS
design tokens, and empty barrel entrypoints so later tasks can add and verify
code cleanly.

**Read first:** [AGENTS.md](../../AGENTS.md),
[Plan 01 — Stack & Subpath Exports](../plans/01-vue-tables-core-and-nuxt-ui.md#stack),
[Plan 01 — Task 02 allowlist](../plans/01-vue-tables-core-and-nuxt-ui.md#task-02--bootstrap--build-pipeline-feature02-bootstrap).

## Concept

- Single unscoped npm package `vue-tables` (`"type": "module"`) exposing `.`,
  `./core`, `./nuxt-ui`, and `./styles.css`.
- `@nuxt/ui` is marked optional in `peerDependenciesMeta` so `/core`-only
  consumers do not need Nuxt UI installed.
- `src/styles/tokens.css` keeps raw CSS custom properties (`--vt-heat-1..4`,
  `--vt-heat-neutral`, `--vt-heat-text` with `--heat-*` compatibility aliases)
  and Tailwind v4 `@utility locked-stripes` / `@utility locked-stripes-soft`,
  copied straight to `dist/styles.css` untouched by PostCSS.
- Multi-entry Vite library build emits `dist/index.js`, `dist/core/index.js`,
  `dist/nuxt-ui/index.js` and matching `.d.ts` files via `vite-plugin-dts`,
  externalizing `vue`, `@tanstack/vue-table`, `@vueuse/core`, and `@nuxt/ui`
  (including all `@nuxt/ui/*` subpaths).

## Contract

- Package name is exactly `vue-tables`, version `0.1.0`, license `MIT`.
- `"files"` restricts tarball to `dist`, `README.md`, and `LICENSE`.
- `"sideEffects"` is `["**/*.css"]`.
- Scripts include `dev`, `build`, `typecheck`, `lint`, `test`, `test:e2e`, and
  `quality`.
- All four subpath entries resolve cleanly after `npm run build`.
- `LICENSE` attributes MIT copyright to `rwal127`.

## Acceptance criteria

- [x] `npm install` succeeds cleanly with `package-lock.json` committed.
- [x] `npm run typecheck` passes.
- [x] `npm run lint` passes.
- [x] `npm test -- --passWithNoTests` passes.
- [x] `npm run build` outputs `dist/index.js`, `dist/core/index.js`,
      `dist/nuxt-ui/index.js`, matching `.d.ts` declarations, and
      `dist/styles.css` preserving `@utility locked-stripes`.
- [x] Only files listed in Plan 01's Task 02 allowlist are created or modified.
