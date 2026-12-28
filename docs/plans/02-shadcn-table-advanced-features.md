# Plan 02 — Advanced `shadcn-table` Features & Reka UI Adapter

* **Author and owner:** `rwal127`
* **Status:** Stub (not drafted or approved)
* **Date:** 2026-12-28

--------------------------------------------------------------------------------

## Planned scope

Plan 02 builds on Plan 01's `vue-tables/core` architecture to close the
remaining feature gap with `anindosarker/shadcn-table` and add a second UI
adapter:

| Area | Feature |
| --- | --- |
| Scale | Row and column virtualization for large datasets |
| Rows | Row expanding and expandable detail panels |
| Data | Grouping and aggregation rows, global search, faceted multi-select filters |
| Editing | Cell, row, modal, and full-table editing modes with validation hooks |
| Layout | Density toggle (compact / normal / comfortable) |
| Adapter | Standalone Reka UI / `shadcn-vue` adapter exported as `vue-tables/shadcn` |

## Prerequisites

- Plan 01 (`Tasks 02–08`) completed, verified, and merged to `main`.
- Draft and owner approval of Plan 02 before writing any Plan 02 code.
