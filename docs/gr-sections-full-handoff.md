# Handoff: Full GR Sections (1–16) dynamic CMS

Use this as the instruction prompt for continuing work. Do not invent a second content system — extend the existing GR Sections pattern.

## Goal

1. All 16 GR sections are dynamic (no empty `comingSoon` shells).
2. Every bullet from `wesite layout/image.png` … `image6.png` is a subsection / sitemap line.
3. Village Admin content CMS = `/admin/gr-sections` only.
4. Super Admin defaults = `/super-admin/default-village-content` (same UI).
5. Public sitemap = GR Sections only (no “इतर पाने”).
6. Duplicate admin sidebar content links removed; keep Subscription, Settings, Campaign Form.

## Source of truth

- `wesite layout/image.png` … `image6.png`
- `src/lib/gr-sections.ts`
- `src/components/admin/gr-sections/editor-map.tsx`
- Existing `/admin/*` pages & Prisma models
- `src/lib/default-village-content.ts` + Super Admin default UI
- `src/app/subdomain/[subdomain]/sitemap/page.tsx`

## Implemented

- Sections 1–2 registered with inline editors
- Sections 3–16 registered with subsections from layout images; `editor: 'admin-link'` → existing `/admin/*` CRUD
- Super Admin Default Village Data GR-style nav + Section 1 template remapper
- SA sections 2–16 open in tracker (defaults guidance UI; JSON template still Section 1)
- Seed: `seedAllGrSectionDefaultsForSubdomain` via `applyDefaultGovernanceTemplateToSubdomain` (idempotent)
- Sitemap “इतर पाने” removed; admin sidebar slimmed to GR-first

## Architecture rules

- One registry (`GR_SECTIONS`) drives village admin, super-admin defaults, sitemap
- Prefer wiring existing admin forms into `editor-map` (or `admin-link` + `adminHref`)
- Defaults are idempotent (fill only when empty)
- Expand `DefaultVillageContent` keys as more sections get template support

## Acceptance

- `/admin/gr-sections` shows 16 open sections with subsection counts
- `/super-admin/default-village-content` mirrors GR UX; Section 1 saves to platform template
- Public `/sitemap` has no “इतर पाने”
- New subdomain create still seeds defaults without wiping later village edits

## Follow-ups (optional)

- Remap Super Admin JSON templates for sections 2–16 (same pattern as Section 1)
- Embed heavy admin forms inline in GR instead of `admin-link` where UX needs it
- Advanced GIS / interactive widgets beyond stub data models
