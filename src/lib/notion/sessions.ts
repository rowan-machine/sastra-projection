import { ReadingSession } from "../types";
import { getNotionClient } from "./client";
import { getPageProperty } from "./adapter";
import { normalizeLane } from "./books";
import { NOTION_DATABASE_IDS } from "../config";
import { devFixtureSessions } from "../fixtures/fixture";

export async function fetchSessions(): Promise<ReadingSession[]> {
  const client = getNotionClient();
  if (!client || !NOTION_DATABASE_IDS.sessions) {
    return devFixtureSessions ?? [];
  }

  const pages: any[] = [];
  let cursor: string | undefined;
  try {
    do {
      const res: any = await client.databases.query({
        database_id: NOTION_DATABASE_IDS.sessions,
        page_size: 100,
        start_cursor: cursor,
      });
      pages.push(...res.results);
      cursor = res.next_cursor ?? undefined;
    } while (cursor);
  } catch (err) {
    console.error("Failed to fetch sessions from Notion:", (err as Error).message);
    return devFixtureSessions ?? [];
  }

  return pages.map((page) => {
    const numberFromLocation = (value: unknown): number => {
      const direct = Number(value);
      if (Number.isFinite(direct)) return direct;
      return Number(String(value ?? "").match(/(?:page|p\.?\s*)\s*(\d+)/i)?.[1] ?? 0);
    };
    const pageStart = numberFromLocation(getPageProperty(page, "Page start"));
    const pageEnd = numberFromLocation(getPageProperty(page, "Page end"));
    const pageDelta = Number(getPageProperty(page, "Page delta") ?? 0) || Math.max(0, pageEnd - pageStart);
    const typeVal = String(getPageProperty(page, "Session type") ?? "").toLowerCase();

    return {
      id: page.id,
      bookId: String(getPageProperty(page, "Book") ?? ""),
      lane: normalizeLane(String(getPageProperty(page, "Lane") ?? "")),
      date: String(getPageProperty(page, "Date") ?? ""),
      minutes: Number(getPageProperty(page, "Timer minutes") ?? 0),
      pageStart,
      pageEnd: pageEnd || undefined,
      pageDelta,
      completed: Boolean(getPageProperty(page, "Session completed") ?? false),
      type: typeVal === "timer" ? "timer" : "manual",
    };
  });
}
