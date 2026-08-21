import { Book, ProgressSnapshot, ProjectionSettings, ReadingSession } from "./types";
import { fetchBooks, normalizeLane } from "./notion/books";
import { fetchSettings } from "./notion/settings";
import { fetchSessions } from "./notion/sessions";
import { getTodayDate } from "./engine/cycle";

export interface DashboardData {
  books: Book[];
  snapshots: ProgressSnapshot[];
  settings: ProjectionSettings;
  syncStatus: string;
  dataHealth: string[];
  asOf: string;
}

function checkDataHealth(books: Book[]): string[] {
  const warnings: string[] = [];
  const orders = new Set<string>();
  for (const b of books) {
    if (!b.totalPages) warnings.push(`${b.title}: missing total pages`);
    if (b.currentPage > b.totalPages) warnings.push(`${b.title}: current page exceeds total`);
    if (b.currentPage < 0) warnings.push(`${b.title}: invalid current page`);
    if (b.conflict) warnings.push(`${b.title}: ${b.conflict}`);
    if (!b.lane) warnings.push(`${b.title}: missing lane`);
    if (b.projectionOrder === undefined) warnings.push(`${b.title}: missing projection order`);
    if (b.projectionOrder !== undefined) {
      const o = `${b.lane}-${b.projectionOrder}`;
      if (orders.has(o)) warnings.push(`${b.title}: duplicate projection order ${b.projectionOrder} in ${b.lane}`);
      orders.add(o);
    }
  }
  return warnings;
}

function augmentBookLanes(books: Book[], sessions: ReadingSession[]) {
  const votes: Record<string, Record<string, number>> = {};
  for (const s of sessions) {
    if (!s.lane) continue;
    votes[s.bookId] = votes[s.bookId] || {};
    votes[s.bookId][s.lane] = (votes[s.bookId][s.lane] || 0) + s.minutes;
  }
  for (const b of books) {
    if (b.lane === "Quest/History" && votes[b.id]) {
      const top = Object.keys(votes[b.id]).sort((a, c) => votes[b.id][c] - votes[b.id][a])[0];
      b.lane = normalizeLane(top);
    }
  }
}

function sessionsToProgressSnapshots(
  sessions: ReadingSession[],
  books: Book[],
  settings: ProjectionSettings,
): ProgressSnapshot[] {
  const today = getTodayDate(settings.timeZone);
  const snapshots: ProgressSnapshot[] = [];

  for (const b of books) {
    const bookSessions = sessions.filter((s) => s.bookId === b.id).sort((a, c) => a.date.localeCompare(c.date));
    const byDate: Record<string, number> = {};

    for (const s of bookSessions) {
      const end = (s.pageEnd ?? 0) || ((s.pageStart ?? 0) + (s.pageDelta ?? 0));
      byDate[s.date] = Math.max(byDate[s.date] || 0, end);
    }

    for (const date of Object.keys(byDate).sort()) {
      snapshots.push({
        id: `session-${b.id}-${date}`,
        date,
        capturedAt: new Date().toISOString(),
        bookId: b.id,
        title: b.title,
        currentPage: byDate[date],
        totalPages: b.totalPages,
        status: b.status,
        lane: b.lane,
        queueGroup: b.queueGroup,
        source: "notion",
        key: `session-snapshot:${date}:${b.id}`,
      });
    }

    const lastSession = Object.values(byDate).pop() ?? 0;
    if (b.currentPage > lastSession || bookSessions.length === 0) {
      snapshots.push({
        id: `current-${b.id}`,
        date: today,
        capturedAt: new Date().toISOString(),
        bookId: b.id,
        title: b.title,
        currentPage: b.currentPage,
        totalPages: b.totalPages,
        status: b.status,
        lane: b.lane,
        queueGroup: b.queueGroup,
        source: "notion",
        key: `current-snapshot:${today}:${b.id}`,
      });
    }
  }

  return snapshots;
}

export async function getDashboardData(): Promise<DashboardData> {
  const [books, settings] = await Promise.all([fetchBooks(), fetchSettings()]);
  const sessions = await fetchSessions();
  augmentBookLanes(books, sessions);
  const snapshots = sessionsToProgressSnapshots(sessions, books, settings);
  const asOf = new Date().toISOString();

  return {
    books,
    snapshots,
    settings,
    syncStatus: "read-only",
    dataHealth: checkDataHealth(books),
    asOf,
  };
}
