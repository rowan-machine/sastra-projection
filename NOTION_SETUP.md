# Notion database setup

The app expects up to four databases. All property names can be aliased through `NOTION_PROPERTY_MAP` if you already use different names.

## 1. Books database

| Property | Type | Purpose |
|----------|------|---------|
| Title | Title | Book title |
| Status | Select | `Not Started` / `In Progress` / `Completed` / `Paused` |
| Current Page | Number | Canonical numerical position |
| Total Pages | Number | Total pages in the book |
| Lane | Select | One of: Foundation, Caitanya-caritāmṛta, NOD and Companions, Kṛṣṇa/Garga, Biography, Quest/History |
| Queue Group | Select | Queue for ordering (usually same as lane) |
| Projection Order | Number | Order within the queue |
| Series | Rich text | Optional series name (e.g., CC, Foundation) |
| Volume/Canto Order | Number | Optional volume/canto order |
| Cover | Files & media or URL | Optional cover image |
| Started date | Date | Optional |
| Completed date | Date | Optional |
| Include in Projections | Checkbox | Include in projections (default true) |
| Current location / chapter | Rich text | Optional location; may conflict with Current Page |

## 2. Progress History database

| Property | Type | Purpose |
|----------|------|---------|
| Snapshot Date | Date | Local calendar date of the snapshot |
| Captured At | Date | Exact ISO timestamp |
| Book | Relation | Relation to Books |
| Book title | Rich text | Denormalized title |
| Current Page | Number | Page at snapshot |
| Total Pages | Number | Total at snapshot |
| Status | Select | Status at snapshot |
| Lane | Select | Lane at snapshot |
| Queue Group | Rich text | Queue group at snapshot |
| Source | Select | `notion`, `auto`, `manual`, etc. |
| Snapshot key | Rich text | Deduplication key: `YYYY-MM-DD:<bookId>` |

## 3. Projection Settings database

| Property | Type | Purpose |
|----------|------|---------|
| Time zone | Rich text | e.g. `America/Chicago` |
| Cycle anchor date | Date | Day 1 of the first cycle (default 2026-08-24) |
| ON-day count | Number | Default `17` |
| REST-day count | Number | Default `7` |
| Default weekend strategy | Select | `Quest and History`, `Balanced`, `Core Śāstra` |
| BG review estimated effort | Number | Estimated study hours (default `9`) |
| Cold-start fallback rates | Rich text | JSON object |
| Cold-start study-integration shares | Rich text | JSON object |
| Pace confidence thresholds | Rich text | JSON object |
| Recency window | Number | Default `3` |
| Biography replacement strategy | Select | `default CC/Quest`, `next biography`, `Foundation/CC split` |
| Released-hour allocation rules | Rich text | JSON object |
| Lane and queue mappings | Rich text | JSON object |
| Weekly schedule blocks | Rich text | JSON array of weekday/hours blocks |

## 4. Reading Sessions database (optional)

| Property | Type | Purpose |
|----------|------|---------|
| Book | Relation | Relation to Books |
| Lane or target group | Select | Lane |
| Date | Date | Session date |
| Timer minutes | Number | Timer-on minutes |
| Page start | Number | Optional |
| Page end | Number | Optional |
| Page delta | Number | Optional |
| Session completed | Checkbox | Whether the full planned block was completed |
| Session type | Select | `timer`, `manual` |

## Property name aliases

If your Notion properties use different names, set `NOTION_PROPERTY_MAP` as a JSON object that maps any of the default keys in `src/lib/notion/adapter.ts` to your actual property names.
