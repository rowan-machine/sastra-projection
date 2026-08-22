# Śāstra Study Projections

A responsive, PWA-ready dashboard that projects your Śāstra reading progress from live Notion data. It uses a 17-day ON / 7-day REST cycle, the real weekday schedule, adaptive reading rates from your own progress history, and three weekend strategies.

## What it answers

- Where you are likely to be after 1 month, 6 months, and 1 year.
- Which books should be complete by each horizon.
- Projected page and percentage for each active book or series.
- How the projection changes under each weekend-reading option.
- What happens when short-book lanes (NOD, Kṛṣṇa/Garga, Biography, etc.) finish.
- How your real reading pace is changing.
- Where you could be if you followed the full planned schedule consistently.

## Tech stack

- Next.js 14 (App Router)
- React + TypeScript
- Tailwind CSS
- `@notionhq/client`
- `next-pwa`
- `date-fns` / `date-fns-tz`
- Vitest for tests

## Quick start

```bash
# Install dependencies
npm install

# Copy environment template and fill in your Notion token/database IDs
cp .env.example .env.local

# Run the development server on port 3001
npm run dev

# Run tests
npm test

# Production build
npm run build
npm run start
```

Open <http://localhost:3001>.

## Environment variables

See `.env.example` for the full list.

| Variable | Purpose |
|----------|---------|
| `NOTION_TOKEN` | Notion internal integration token (server-only) |
| `NOTION_BOOKS_DATABASE_ID` | Books database ID |
| `NOTION_SESSIONS_DATABASE_ID` | Reading Sessions database ID |
| `NOTION_PROGRESS_DATABASE_ID` | Optional legacy read-only Progress History database ID |
| `NOTION_SETTINGS_DATABASE_ID` | Optional read-only Projection Settings database ID |
| `USE_DEV_FIXTURE` | `true` to use the local fixture when Notion is not configured |

## Notion setup

See [NOTION_SETUP.md](./NOTION_SETUP.md). The app adapts to the existing `sastra-companion` schema; do not add projection-only properties to the shared databases.

## Deployment on Vercel

1. Push this repository to GitHub.
2. Import the repo in Vercel.
3. Add the environment variables from `.env.example` in the Vercel dashboard.
4. The default build command is `npm run build`; the default dev port is 3001.

## PWA support

The app registers a service worker, ships a `manifest.json`, and uses `standalone` display mode. `next-pwa` generates the service worker at build time and disables it in development to avoid caching issues.

## Progress history

The app derives pace evidence from the existing Reading Sessions and current Book positions. `/api/snapshots` is intentionally disabled so this app cannot create Notion records.

## Projections

The engine supports two modes:

- **Current Pattern** — uses real-world pages per scheduled ON hour, including missed or zero-progress ON days.
- **Full Schedule** — uses the observed study-integrated rate across 100% of future scheduled blocks.

Weekend strategies and biography replacement can be switched from the UI; the projections recalculate locally without another Notion request.

## Security

- The Notion token and `SNAPSHOT_SECRET` are read only on the server.
- Every Notion database is treated as read-only by this app.
- Projection-only lane ordering and conservative page estimates stay inside this repository and are never written back to Notion.
- In a public deployment, protect the dashboard with authentication or Vercel access control.

## License

Private. For the user’s personal study use.
