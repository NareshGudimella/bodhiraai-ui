# Dashboard design kit (not in legacy, 2026-11-29)

The look every dashboard page follows: modern, high-end, enterprise. Components live in
`src/components/kit.tsx` (server-safe) and `src/components/kit-dialog.tsx` (client modal). Reference pages:

| Pattern | Reference |
|---|---|
| List page: hero with figures, segmented filters, search, grouped cards or a sortable table | `src/app/(app)/(library)/subjects/page.tsx` |
| Detail page: trail, tinted hero with chips + details + stats, panel list, modal "+ New" | `src/app/(app)/(library)/subjects/[id]/page.tsx` + `chapter-form.tsx` |
| Grid/overview page | `src/app/(app)/super/curriculum/page.tsx`, `board-card.tsx` |
| Settings read-only first, Edit opens the form | `src/app/(app)/super/curriculum/[board]/[grade]/[syllabus]/settings-panel.tsx` |
| Dashboard with charts | `src/app/(app)/super/page.tsx`, `super/dashboard-parts.tsx`, `src/components/charts/*` |

## Rules

1. **Anatomy**: `Trail` (detail pages) → `PageHero` (eyebrow, title, subtitle, chips, details, actions, `stats`) →
   toolbar (`Segmented` tabs with counts, search with an icon) → `Panel`s → `EmptyState`.
   List pages without a hero-worthy entity may keep `PageHeader` but should still show figures and filters.
2. **Secondary forms open on demand.** A "create" form that is not the page's main job goes in
   `ModalButton` (kit-dialog); the form calls `useCloseOnSuccess(state)` and offers Cancel via `useModalClose()`.
   An entity's own settings show **read-only first** with an Edit button.
3. **Lists**: rows are one big link (`rowClass`, `rowLinkClass`); buttons inside get `relative z-10`.
   Status uses `StatusPill`. Counts are pluralised properly ("1 chapter"). Zero/empty states are explicit
   (amber "No chapters yet"), never a bare 0 that looks broken.
4. **Filters live in the URL** (`Segmented` links, GET forms), so views can be shared and reloaded.
5. **Mobile**: grids get `[&>*]:min-w-0`; stats go two per row; toolbars are not sticky below `lg`.
6. **Parity**: same data, actions, field names, validation, URLs and role access as before. Presentation only.
7. Tokens only (`brand`, `primary`, `card`, `page`, `ink`, `line`, …); `rounded-2xl` surfaces, `shadow-card`,
   `ring-1 ring-line`; no new dependencies.
