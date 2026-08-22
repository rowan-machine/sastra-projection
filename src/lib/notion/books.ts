import { Book, BookStatus, Lane } from "../types";
import { getNotionClient } from "./client";
import { getPageProperty, getPropertyMap } from "./adapter";
import { NOTION_DATABASE_IDS } from "../config";
import { devFixtureBooks } from "../fixtures/fixture";
import { CC_SET_TOTAL_PAGES, projectionEstimateForTitle } from "./projectionEstimates";

type CourseLane = "Primary" | "Companion" | "Biography" | "Quest" | "Bedtime" | "";
type WorkingBook = Book & {
  sourceSequence: number;
  totalChapters: number;
  explicitInclude?: boolean;
};

export function normalizeLane(value: string): Lane {
  const known: Record<string, Lane> = {
    Foundation: "Foundation",
    Primary: "Foundation",
    "Caitanya-caritāmṛta": "Caitanya-caritāmṛta",
    CC: "Caitanya-caritāmṛta",
    "NOD and Companions": "NOD and Companions",
    NoD: "NOD and Companions",
    Companion: "NOD and Companions",
    Expansion: "NOD and Companions",
    Bedtime: "NOD and Companions",
    "Kṛṣṇa/Garga": "Kṛṣṇa/Garga",
    "KB-Garga": "Kṛṣṇa/Garga",
    Biography: "Biography",
    "Quest/History": "Quest/History",
    Quest: "Quest/History",
  };
  return known[value] ?? "Quest/History";
}

function normalizeStatus(value: string): BookStatus {
  const v = value.toLowerCase();
  if (v.includes("complete") || v.includes("finish")) return "Completed";
  if (v.includes("pause") || v.includes("hold")) return "Paused";
  if (v.includes("reading") || v.includes("second pass") || v.includes("progress") || v.includes("active") || v.includes("started")) return "In Progress";
  return "Not Started";
}

function relationIds(page: any, propertyName: string): string[] {
  const prop = page.properties?.[propertyName];
  return prop?.type === "relation" ? prop.relation.map((r: any) => r.id) : [];
}

async function fetchCourseLanes(client: any, pages: any[]): Promise<Map<string, CourseLane>> {
  const ids = Array.from(new Set(pages.flatMap((page) => relationIds(page, "Course"))));
  const lanes = new Map<string, CourseLane>();
  await Promise.all(ids.map(async (id) => {
    try {
      const course: any = await client.pages.retrieve({ page_id: id });
      lanes.set(id, String(getPageProperty(course, "Lane Type") ?? "") as CourseLane);
    } catch {
      lanes.set(id, "");
    }
  }));
  return lanes;
}

function laneFromTitle(title: string): Lane {
  if (/Caitanya-caritāmṛta/i.test(title)) return "Caitanya-caritāmṛta";
  if (/Garga-saṁhitā|Kṛṣṇa, the Supreme|Kṛṣṇa Book/i.test(title)) return "Kṛṣṇa/Garga";
  if (/Prabhupāda|His Divine Grace|Swami in a Strange Land/i.test(title)) return "Biography";
  if (/Bhagavad-gītā|Śrīmad-Bhāgavatam|Song of God/i.test(title)) return "Foundation";
  if (/Bṛhad-bhāgavatāmṛta|Vedic Paradigm/i.test(title)) return "Quest/History";
  return "NOD and Companions";
}

function deriveLane(title: string, targetGroup: string, laneOverride: string, courseLanes: CourseLane[]): Lane {
  if (targetGroup) return normalizeLane(targetGroup);
  if (laneOverride) return normalizeLane(laneOverride);
  const courseLane = courseLanes.find(Boolean);
  if (courseLane) return normalizeLane(courseLane);
  return laneFromTitle(title);
}

function deriveSeries(title: string, lane: Lane, existing: string): string {
  if (existing) return existing;
  if (lane === "Caitanya-caritāmṛta") return "CC";
  if (/Śrīmad-Bhāgavatam/i.test(title)) return "Śrīmad-Bhāgavatam";
  if (/Garga-saṁhitā/i.test(title)) return "Garga-saṁhitā";
  if (/Śrīla Prabhupāda-līlāmṛta/i.test(title)) return "Biography replacement";
  return lane;
}

function applyProjectionEstimates(books: WorkingBook[]) {
  for (const book of books) {
    if (book.totalPages > 0 || book.lane === "Caitanya-caritāmṛta") continue;
    const label = book.volumeOrder ? `${book.title} Volume ${Math.trunc(book.volumeOrder)}` : book.title;
    const estimate = projectionEstimateForTitle(label);
    if (estimate) {
      book.totalPages = estimate;
      book.totalPagesSource = "projection estimate";
    }
  }

  const ccBooks = books.filter((b) => b.lane === "Caitanya-caritāmṛta");
  const missing = ccBooks.filter((b) => b.totalPages <= 0).sort((a, b) => a.sourceSequence - b.sourceSequence);
  const knownTotal = ccBooks.reduce((sum, b) => sum + Math.max(0, b.totalPages), 0);
  const budget = Math.max(0, CC_SET_TOTAL_PAGES - knownTotal);
  const totalWeight = missing.reduce((sum, b) => sum + Math.max(1, b.totalChapters), 0);
  let assigned = 0;

  missing.forEach((book, index) => {
    const estimate = index === missing.length - 1
      ? Math.max(1, budget - assigned)
      : Math.max(1, Math.round(budget * Math.max(1, book.totalChapters) / Math.max(1, totalWeight)));
    book.totalPages = estimate;
    book.totalPagesSource = "projection estimate";
    assigned += estimate;
  });
}

function statusRank(status: BookStatus): number {
  if (status === "Completed") return 0;
  if (status === "In Progress") return 1;
  if (status === "Not Started") return 2;
  return 3;
}

function assignProjectionOrder(books: WorkingBook[]) {
  const lanes = new Map<Lane, WorkingBook[]>();
  for (const book of books) {
    const list = lanes.get(book.lane) ?? [];
    list.push(book);
    lanes.set(book.lane, list);
  }
  for (const laneBooks of Array.from(lanes.values())) {
    laneBooks.sort((a, b) => statusRank(a.status) - statusRank(b.status)
      || a.sourceSequence - b.sourceSequence
      || a.title.localeCompare(b.title)
      || a.id.localeCompare(b.id));
    laneBooks.forEach((book, index) => {
      book.projectionOrder = index + 1;
      book.queueGroup = book.lane;
    });
  }
}

export async function fetchBooks(): Promise<Book[]> {
  const client = getNotionClient();
  if (!client || !NOTION_DATABASE_IDS.books) return devFixtureBooks;

  const map = getPropertyMap(process.env.NOTION_PROPERTY_MAP);
  const pages: any[] = [];
  let cursor: string | undefined;
  try {
    do {
      const res: any = await client.databases.query({ database_id: NOTION_DATABASE_IDS.books, page_size: 100, start_cursor: cursor });
      pages.push(...res.results);
      cursor = res.next_cursor ?? undefined;
    } while (cursor);
  } catch (err) {
    console.error("Failed to fetch books from Notion:", (err as Error).message);
    return devFixtureBooks;
  }

  const courseLaneById = await fetchCourseLanes(client, pages);
  const books: WorkingBook[] = pages.map((page) => {
    const title = String(getPageProperty(page, map.title) ?? "Untitled");
    const sourceStatus = normalizeStatus(String(getPageProperty(page, map.status) ?? ""));
    const notionTotal = Number(getPageProperty(page, map.totalPages) ?? 0);
    let current = Number(getPageProperty(page, map.currentPage) ?? 0);
    if (sourceStatus === "Completed" && notionTotal > 0 && current <= 0) current = notionTotal;
    const location = String(getPageProperty(page, map.location) ?? "");
    const warnings: string[] = [];
    let conflict: string | undefined;

    const parsedLocation = Number(location.match(/(?:page|p\.?\s*)\s*(\d+)/i)?.[1] ?? NaN);
    if (Number.isFinite(parsedLocation) && parsedLocation !== current) {
      conflict = `Current Page (${current}) differs from location (${parsedLocation}). Using Current Page.`;
      warnings.push("Current Page/location conflict");
    }

    const courseIds = relationIds(page, "Course");
    const targetGroup = String(getPageProperty(page, "Target Group") ?? "");
    const laneOverride = String(getPageProperty(page, "Lane Override") ?? "");
    const lane = deriveLane(title, targetGroup, laneOverride, courseIds.map((id) => courseLaneById.get(id) ?? ""));
    const sourceSequence = Number(getPageProperty(page, map.projectionOrder) ?? 9999);
    const volumeText = String(getPageProperty(page, "Volume") ?? "");
    const volumeNumber = Number(volumeText.match(/(\d+)/)?.[1] ?? 0);
    const explicitIncludeProp = page.properties?.[map.includeInProjections];
    const explicitInclude = explicitIncludeProp?.type === "checkbox" ? Boolean(explicitIncludeProp.checkbox) : undefined;

    return {
      id: page.id,
      title,
      status: sourceStatus,
      currentPage: current,
      totalPages: notionTotal,
      totalPagesSource: notionTotal > 0 ? "notion" : undefined,
      lane,
      queueGroup: lane,
      projectionOrder: sourceSequence,
      sourceSequence: Number.isFinite(sourceSequence) ? sourceSequence : 9999,
      totalChapters: Number(getPageProperty(page, "Total Chapters") ?? 0),
      series: deriveSeries(title, lane, String(getPageProperty(page, map.series) ?? "")),
      volumeOrder: volumeNumber || Number(getPageProperty(page, map.volumeOrder) ?? 0),
      cover: String(getPageProperty(page, map.cover) ?? ""),
      startedAt: String(getPageProperty(page, map.startedAt) ?? ""),
      completedAt: String(getPageProperty(page, map.completedAt) ?? ""),
      includeInProjections: false,
      explicitInclude,
      location,
      releaseGroup: String(getPageProperty(page, map.releaseGroup) ?? ""),
      replacementGroup: String(getPageProperty(page, map.replacementGroup) ?? ""),
      currentPercentage: 0,
      conflict,
      warnings,
    };
  });

  applyProjectionEstimates(books);
  assignProjectionOrder(books);

  for (const book of books) {
    const isHourBasedReview = /^Song of God$/i.test(book.title);
    book.includeInProjections = book.explicitInclude ?? (book.totalPages > 0 && !isHourBasedReview);
    if (book.currentPage > book.totalPages && book.totalPages > 0) book.warnings.push("Current page greater than total");
    if (book.currentPage < 0) book.warnings.push("Invalid current page");
    book.currentPercentage = book.totalPages > 0 ? Math.min(1, Math.max(0, book.currentPage / book.totalPages)) : 0;
    delete (book as Partial<WorkingBook>).sourceSequence;
    delete (book as Partial<WorkingBook>).totalChapters;
    delete (book as Partial<WorkingBook>).explicitInclude;
  }

  return books;
}
