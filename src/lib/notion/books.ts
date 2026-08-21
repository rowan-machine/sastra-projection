import { Book, BookStatus, Lane } from "../types";
import { getNotionClient } from "./client";
import { getPageProperty, getPropertyMap } from "./adapter";
import { NOTION_DATABASE_IDS } from "../config";
import { devFixtureBooks } from "../fixtures/fixture";

export function normalizeLane(value: string): Lane {
  const known: Record<string, Lane> = {
    Foundation: "Foundation",
    "Caitanya-caritāmṛta": "Caitanya-caritāmṛta",
    "NOD and Companions": "NOD and Companions",
    "Kṛṣṇa/Garga": "Kṛṣṇa/Garga",
    Biography: "Biography",
    "Quest/History": "Quest/History",
  };
  return known[value] ?? "Quest/History";
}

function normalizeStatus(value: string): BookStatus {
  const v = value.toLowerCase();
  if (v.includes("complete") || v.includes("finish")) return "Completed";
  if (v.includes("pause") || v.includes("hold")) return "Paused";
  if (v.includes("progress") || v.includes("active") || v.includes("started")) return "In Progress";
  return "Not Started";
}

export async function fetchBooks(): Promise<Book[]> {
  const client = getNotionClient();
  if (!client || !NOTION_DATABASE_IDS.books) {
    return devFixtureBooks;
  }

  const map = getPropertyMap(process.env.NOTION_PROPERTY_MAP);
  const pages: any[] = [];
  let cursor: string | undefined;
  try {
    do {
      const res: any = await client.databases.query({
        database_id: NOTION_DATABASE_IDS.books,
        start_cursor: cursor,
      });
      pages.push(...res.results);
      cursor = res.next_cursor ?? undefined;
    } while (cursor);
  } catch (err) {
    console.error("Failed to fetch books from Notion:", (err as Error).message);
    return devFixtureBooks;
  }

  return pages.map((page) => {
    const title = String(getPageProperty(page, map.title) ?? "Untitled");
    const current = Number(getPageProperty(page, map.currentPage) ?? 0);
    const total = Number(getPageProperty(page, map.totalPages) ?? 0);
    const location = String(getPageProperty(page, map.location) ?? "");
    const warnings: string[] = [];
    let conflict: string | undefined;

    let parsedLocation: number | undefined;
    const m = location.match(/(?:page|p\.?\s*)\s*(\d+)/i);
    if (m) parsedLocation = Number(m[1]);

    const canonical = parsedLocation !== undefined && parsedLocation !== current
      ? current
      : current;

    if (parsedLocation !== undefined && parsedLocation !== current) {
      conflict = `Current Page (${current}) differs from location (${parsedLocation}). Using Current Page.`;
      warnings.push("Current Page/location conflict");
    }

    if (!total) warnings.push("Missing total page count");
    if (canonical > total) warnings.push("Current page greater than total");
    if (canonical < 0) warnings.push("Invalid current page");

    const lane = normalizeLane(String(getPageProperty(page, map.lane) ?? ""));

    return {
      id: page.id,
      title,
      status: normalizeStatus(String(getPageProperty(page, map.status) ?? "")),
      currentPage: canonical,
      totalPages: total,
      lane,
      queueGroup: String(getPageProperty(page, map.queueGroup) ?? ""),
      projectionOrder: Number(getPageProperty(page, map.projectionOrder) ?? 0),
      series: String(getPageProperty(page, map.series) ?? ""),
      volumeOrder: Number(getPageProperty(page, map.volumeOrder) ?? 0),
      cover: String(getPageProperty(page, map.cover) ?? ""),
      startedAt: String(getPageProperty(page, map.startedAt) ?? ""),
      completedAt: String(getPageProperty(page, map.completedAt) ?? ""),
      includeInProjections: Boolean(getPageProperty(page, map.includeInProjections) ?? true),
      location,
      releaseGroup: String(getPageProperty(page, map.releaseGroup) ?? ""),
      replacementGroup: String(getPageProperty(page, map.replacementGroup) ?? ""),
      currentPercentage: total > 0 ? Math.min(1, Math.max(0, canonical / total)) : 0,
      conflict,
      warnings,
    };
  });
}
