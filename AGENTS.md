# vue-tables — Agent Instructions

You are an implementation agent for **`vue-tables`**: a reusable Vue 3 data
table npm package inspired by `shadcn-table`, featuring share/rank heatmaps,
pinned totals, frozen-pane scroll cues, crosshair hover, window-fitted height,
in-page fullscreen, and CLS-free loading skeletons.

`CLAUDE.md` is a relative symlink to this file. Edit `AGENTS.md` only and keep
the symlink.

## Stack

| Need | Package | Note |
| --- | --- | --- |
| Framework | `vue` 3.5+ | Composition API, `<script setup lang="ts">` only |
| Table engine | `@tanstack/vue-table` 8 | Headless state, sorting, pinning, ordering, visibility, selection, pagination |
| Browser utils | `@vueuse/core` 13 / 14 | `useResizeObserver`, `useEventListener`, storage guards |
| UI adapter (Plan 01) | `@nuxt/ui` 4 | Optional peer dependency; isolated strictly inside `src/nuxt-ui/` |
| Styling | Tailwind CSS 4 | Tokens shipped as raw CSS (`src/styles/tokens.css` -> `dist/styles.css`) |
| Build | Vite + `vite-plugin-dts` | Multi-entry ESM + `.d.ts` + raw CSS subpath exports |
| Types | TypeScript strict + `vue-tsc` | No `any` without documented reason |
| Unit / component tests | Vitest + `@vue/test-utils` + `happy-dom` | Core utils, composables, and Nuxt UI adapter components |
| E2E tests | Playwright | Runs against `playground/` in headless Chromium |
| Lint | ESLint flat config | TypeScript + Vue 3 rules |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the local Vite `playground/` demo app on `http://127.0.0.1:5179` (proxied by Laravel Valet at `https://vue-tables.test`) |
| `npm run build` | Builds multi-entry ESM bundles, `.d.ts` files, and `dist/styles.css` |
| `npm run typecheck` | Runs `vue-tsc --noEmit` across library and playground |
| `npm run lint` | Runs ESLint across source, playground, and tests |
| `npm test` | Runs Vitest unit and component tests |
| `npm run test:e2e` | Runs Playwright browser E2E tests against `playground/` |
| `npm run quality` | Runs `typecheck`, `lint`, `test`, and `build` |
| `npm pack --dry-run` | Verifies only `dist/`, `README.md`, `LICENSE`, and `package.json` ship |

## How to work

1. **Read the overview first.** Start with
   [docs/overview/00-overview.md](docs/overview/00-overview.md).
2. **Read the approved design.** Active plan is listed in
   [docs/plans/00-list.md](docs/plans/00-list.md) (Plan 01 for Tasks 02–08).
3. **Read the task brief.** Open the assigned `docs/progress/NN-*.md` brief
   and obey its matching file allowlist table in Plan 01.
4. **Check library APIs.** Verify installed package APIs and types in
   `node_modules` or official docs before calling them; never guess options.
5. **Branch.** Work on `feature/NN-{slug}` branched from `dev`.
6. **Implement.** Code lives in `src/`, `playground/`, and `tests/`, never
   in `docs/`.
7. **Verify.** Run all required checks and report exact command results.
8. **Report.** Stop and report to the coordinator with summary, diff scope,
   verification output, and any open questions or deviations.

## Hard rules

- **Open source first.** Build on `@tanstack/vue-table`, `@vueuse/core`, and
  `@nuxt/ui` rather than reimplementing headless table engines or primitives.
- **Layered boundaries.** `src/core/` must have zero `@nuxt/ui`, DOM-library,
  or host-application domain imports. UI-specific components belong in `src/nuxt-ui/`.
- **Generic domain-neutral code.** Keep all source code, demos, docs, and tests
  strictly generic and free of any host-application or business-specific terms.
- **Open-source privacy gate.** Never commit secrets, tokens, `.env` values,
  personal emails, SSH key paths, local workstation paths, or private
  repository/domain references in any tracked file or commit message.
- **Vue 3 best practices.** Use `<script setup lang="ts">`, `shallowRef()` for
  primitives and replaced snapshots, `useTemplateRef()` for template refs,
  `defineModel()` for two-way bindings, typed `defineProps`/`defineEmits`/
  `InjectionKey`, options-object composables with `MaybeRefOrGetter` +
  `toValue()`, no prop mutation, and `onScopeDispose()` cleanup.
- **Stay inside the task's file allowlist.** A file not listed in Plan 01's
  task table needs coordinator approval and a spec amendment first.
- **No code in `docs/`.** Docs hold concepts, contracts, tables, ASCII
  diagrams, and acceptance criteria only.
- **No push without permission.** Never run `git push` unless the user
  explicitly asks.

## Commit rule

Conventional commits: `type(scope): summary`, e.g. `feat(core): add layout utils`.
Branches: `feature/NN-*` -> `dev` -> `main`.

## Docs layout

Numbered files (`NN-name.md`), tables over prose, ASCII diagrams, no code.

| Folder | Holds |
| --- | --- |
| `docs/overview/` | Purpose, architecture, decisions log, non-goals, glossary |
| `docs/plans/` | Plan index and EGM design plans with task file allowlists |
| `docs/progress/` | Agent prompt, roadmap checklist, spec amendments log, task briefs |
| `docs/api/` | Public package subpath API contract |
| `docs/qa/` | Acceptance checklist and E2E / consumer verification script |
