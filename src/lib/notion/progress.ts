import { ProgressSnapshot } from "../types";
import { getNotionClient } from "./client";
import { getPageProperty, getPropertyMap } from "./adapter";
import { NOTION_DATABASE_IDS } from "../config";
import { devFixtureProgress } from "../fixtures/fixture";
import { getTodayDate } from "../engine/cycle";

export async function fetchProgressHistory(): Promise<ProgressSnapshot[]> {
  const client = getNotionClient();
  if (!client || !NOTION_DATABASE_IDS.progress) {
    return devFixtureProgress;
  }

  const map = getPropertyMap(process.env.NOTION_PROPERTY_MAP);
  const pages: any[] = [];
  let cursor: string | undefined;
  do {
    const res: any = await client.databases.query({
      database_id: NOTION_DATABASE_IDS.progress,
      start_cursor: cursor,
    });
    pages.push(...res.results);
    cursor = res.next_cursor ?? undefined;
  } while (cursor);

  return pages.map((page) => ({
    id: page.id,
    date: String(getPageProperty(page, map.snapshotDate) ?? ""),
    capturedAt: String(getPageProperty(page, map.capturedAt) ?? ""),
    bookId: String(getPageProperty(page, map.bookRelation) ?? ""),
    title: String(getPageProperty(page, map.bookTitle) ?? ""),
    currentPage: Number(getPageProperty(page, map.currentPage) ?? 0),
    totalPages: Number(getPageProperty(page, map.totalPages) ?? 0),
    status: getPageProperty(page, map.status) as any,
    lane: getPageProperty(page, map.lane) as any,
    queueGroup: String(getPageProperty(page, map.queueGroup) ?? ""),
    source: "notion",
    key: String(getPageProperty(page, map.snapshotKey) ?? ""),
  }));
}

export function snapshotKey(bookId: string, date: string): string {
  return `${date}:${bookId}`;
}

export async function ensureTodaySnapshot(books: any[], settings: { timeZone: string }): Promise<string> {
  const client = getNotionClient();
  if (!client || !NOTION_DATABASE_IDS.progress) {
    return "no Notion configuration";
  }

  const today = getTodayDate(settings.timeZone);
  const existing = await fetchProgressHistory();
  const needed: any[] = [];

  for (const b of books.filter((b: any) => b.includeInProjections !== false)) {
    const key = snapshotKey(b.id, today);
    if (existing.some((s) => s.key === key)) continue;
    needed.push(b);
  }

  for (const b of needed) {
    const key = snapshotKey(b.id, today);
    await client.pages.create({
      parent: { database_id: NOTION_DATABASE_IDS.progress },
      properties: {
        Title: { title: [{ text: { content: `${b.title} — ${today}` } }] },
        [getPropertyMap().snapshotDate]: { date: { start: today } },
        [getPropertyMap().capturedAt]: { date: { start: new Date().toISOString() } },
        [getPropertyMap().bookRelation]: { relation: [{ id: b.id }] },
        [getPropertyMap().bookTitle]: { rich_text: [{ text: { content: b.title } }] },
        [getPropertyMap().currentPage]: { number: b.currentPage },
        [getPropertyMap().totalPages]: { number: b.totalPages },
        [getPropertyMap().status]: { select: { name: b.status } },
        [getPropertyMap().lane]: { select: { name: b.lane } },
        [getPropertyMap().source]: { select: { name: "auto" } },
        [getPropertyMap().snapshotKey]: { rich_text: [{ text: { content: key } }] },
      },
    });
  }

  return needed.length > 0 ? `recorded ${needed.length} snapshots` : "already up to date";
}
