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
| `NOTION_PROGRESS_DATABASE_ID` | Progress History database ID |
| `NOTION_SETTINGS_DATABASE_ID` | Projection Settings database ID |
| `NOTION_SESSIONS_DATABASE_ID` | (Optional) Reading Sessions database ID |
| `SNAPSHOT_SECRET` | Bearer token protecting `/api/snapshots` |
| `USE_DEV_FIXTURE` | `true` to use the local fixture when Notion is not configured |

## Notion setup

See [NOTION_SETUP.md](./NOTION_SETUP.md) for the required database schemas and property mappings.

## Deployment on Vercel

1. Push this repository to GitHub.
2. Import the repo in Vercel.
3. Add the environment variables from `.env.example` in the Vercel dashboard.
4. The default build command is `npm run build`; the default dev port is 3001.
5. Schedule a daily `POST` to `/api/snapshots` with the `Authorization: Bearer <SNAPSHOT_SECRET>` header to capture daily progress automatically.

## PWA support

The app registers a service worker, ships a `manifest.json`, and uses `standalone` display mode. `next-pwa` generates the service worker at build time and disables it in development to avoid caching issues.

## Snapshots

The app captures a deduplicated daily snapshot for each active book if one does not already exist for that local calendar day. The `/api/snapshots` endpoint is protected by `SNAPSHOT_SECRET` so it can be called safely by a scheduler.

## Projections

The engine supports two modes:

- **Current Pattern** — uses real-world pages per scheduled ON hour, including missed or zero-progress ON days.
- **Full Schedule** — uses the observed study-integrated rate across 100% of future scheduled blocks.

Weekend strategies and biography replacement can be switched from the UI; the projections recalculate locally without another Notion request.

## Security

- The Notion token and `SNAPSHOT_SECRET` are read only on the server.
- The Books and Reading Sessions databases are treated as read-only by this app.
- Only the Progress History and Projection Settings databases may be written.
- In a public deployment, protect the dashboard with authentication or Vercel access control.

## License

Private. For the user’s personal study use.
