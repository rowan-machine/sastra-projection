# Shared Notion setup (read-only)

This app reads the same databases as `sastra-companion`. It must not add, rename, or update properties in those databases.

## Required databases

### Śāstra Books

The compatibility adapter reads the existing properties:

- `Book Title`, `Status`, `Current Page`, `Total Pages`, and `Current Location`
- `Course`, `Lane Override`, and `Target Group`
- `Sequence`, `Canto`, `Part`, `Volume`, and `Total Chapters`

Projection lanes are derived in this order:

1. `Target Group` for CC, NoD, and KB-Garga
2. `Lane Override`
3. the related Course's `Lane Type`
4. a title-based fallback for legacy rows

The app creates unique queue order numbers in memory from `Status` and `Sequence`; no `Lane`, `Queue Group`, or `Projection Order` properties are required in Notion.

### Reading Sessions

The adapter reads:

- `Book`, `Lane`, and `Date`
- `Actual New Reading Minutes` (falling back to `Duration in Minutes`)
- `Pages Read`, `Start Location`, and `End Location`
- `Session Complete` and `Session Type`

The related Book determines whether a Bedtime session belongs to CC, NoD, or Kṛṣṇa/Garga.

## Projection-only estimates

Some future curriculum rows intentionally have no physical-edition page total. Conservative estimates for those rows live in `src/lib/notion/projectionEstimates.ts`; they are never written to Notion. The CC volume estimates are chapter-weighted portions of the established 7,379-page set total. Song of God is excluded from page projections because the temporary BG review is modeled in study hours.

## Optional read-only databases

Legacy Progress History and Projection Settings databases may be configured for reads, but the current dashboard does not need them. `/api/snapshots` is disabled and returns HTTP 405.

## Environment variables

- `NOTION_TOKEN`
- `NOTION_BOOKS_DATABASE_ID` or `NOTION_DB_BOOKS`
- `NOTION_SESSIONS_DATABASE_ID` or `NOTION_DB_SESSIONS`
- Optional: `NOTION_SETTINGS_DATABASE_ID`
- Optional: `NOTION_PROGRESS_DATABASE_ID`

`NOTION_PROPERTY_MAP` remains available for nonstandard property aliases, but it is not needed for the current shared schema.
