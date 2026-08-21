export const NOTION_TOKEN = process.env.NOTION_TOKEN || "";

export const NOTION_DATABASE_IDS = {
  books: process.env.NOTION_BOOKS_DATABASE_ID || process.env.NOTION_DB_BOOKS || "",
  progress: process.env.NOTION_PROGRESS_DATABASE_ID || process.env.NOTION_DB_PROGRESS || "",
  settings: process.env.NOTION_SETTINGS_DATABASE_ID || process.env.NOTION_DB_SETTINGS || "",
  sessions: process.env.NOTION_SESSIONS_DATABASE_ID || process.env.NOTION_DB_SESSIONS || "",
};

export const USE_DEV_FIXTURE =
  !NOTION_DATABASE_IDS.books || process.env.USE_DEV_FIXTURE === "true";

export const SNAPSHOT_SECRET = process.env.SNAPSHOT_SECRET || "";

export const DEFAULT_TIME_ZONE = "America/Chicago";

export const DEFAULT_ANCHOR = "2026-08-24";
