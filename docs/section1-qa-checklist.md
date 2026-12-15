# Section 1 (मुख्यपृष्ठ) — QA checklist

GR Section 1 registry: `src/lib/gr-sections.ts` (`id: home`).  
Admin: `/admin/gr-sections/home`. Public: village homepage `/`.

## Coverage matrix

| GR point | Admin | Public | Notes |
|---|---|---|---|
| Hero Banner | `/admin/gr-sections/home/hero-banner` | `#hero` | Photo + slogan via HomepageSettings; logo on VillageInfo/header |
| Quick Info | `.../quick-info` | `#quick-info` | Stats JSON (population, houses, literacy, wards, area, water) |
| Latest News | `.../news-updates` | `#news-updates` | NewsItem CRUD |
| Weather | `.../weather-widget` | `#weather` | SectionContent googleLink / embedUrl |
| Quote / Message | `.../daily-message` | `#daily-message` | DailyMessage |
| Language Switcher | info-only | Header translate | No form |
| Welcome Video | `.../welcome-video` | `#welcome-video` | VillageInfo.welcomeVideo |
| Progress Meter | `.../progress-meter` | `#progress-meter` | ProgressMetric |

## A. Admin GR tracker

1. Section title: मुख्यपृष्ठ (गाव एक दृष्टिक्षेपात) / Home Page
2. Exactly 8 cards in order listed above
3. Language card is info-only (`पहा`)
4. Welcome Video + Progress Meter under नवोन्मेषी कल्पना (sitemap)
5. Each editable card opens a real editor
6. After save, tracker leaves “अद्याप भरलेले नाही”

## B. Field-level

7. Hero: photos + headings (MR/EN)
8. Quick Info: population, houses, literacy, wards, area, water sources
9. News: at least one item
10. Weather: Google link and/or embed URL
11. Quote: message + author
12. Welcome Video: URL/metadata
13. Progress: Samruddha / cleanliness % / tap water %

## C. Public homepage

14. Anchors render with data: hero, quick-info, news, weather, daily-message, welcome-video, progress-meter
15. Language switcher works (MR/HI/EN) without GR form
16. Empty new village homepage does not crash

## D. Default Village Data (Super Admin)

17. Super Admin can CRUD Section 1 template at `/super-admin/default-village-content`
18. New subdomain create copies template into village (idempotent when empty)
19. Later template edits do not overwrite filled villages
20. Website content reset re-applies current Section 1 template
21. Language switcher needs no seeded form data
