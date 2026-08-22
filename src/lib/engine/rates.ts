import { addDays } from "date-fns";
import { fromZonedTime } from "date-fns-tz";
import { Book, ConfidenceThresholds, Lane, ProjectionSettings, ProgressSnapshot, Rate, ReadingSession } from "../types";
import { getScheduledHoursBetween } from "./schedule";

function laneFallbackKey(lane: Lane): keyof ProjectionSettings["coldStartFallbacks"] | null {
  if (lane === "Foundation") return "Foundation/SB";
  if (lane === "Caitanya-caritāmṛta") return "Caitanya-caritāmṛta";
  if (lane === "NOD and Companions") return "Lighter companion works";
  if (lane === "Kṛṣṇa/Garga") return "Kṛṣṇa/Garga";
  if (lane === "Biography") return "Biography";
  if (lane === "Quest/History") return "Quest/History";
  return null;
}

function integrationShare(lane: Lane, settings: ProjectionSettings): number {
  const map: Record<string, number> = {
    Foundation: settings.coldStartIntegration.Foundation,
    "Caitanya-caritāmṛta": settings.coldStartIntegration.broad,
    "NOD and Companions": settings.coldStartIntegration.broad,
    "Kṛṣṇa/Garga": settings.coldStartIntegration.broad,
    Biography: settings.coldStartIntegration.Biography,
    "Quest/History": settings.coldStartIntegration["Quest/History"],
  };
  return map[lane] ?? settings.coldStartIntegration.broad;
}

function fallbackRate(lane: Lane, settings: ProjectionSettings): number {
  const key = laneFallbackKey(lane);
  const base = key ? settings.coldStartFallbacks[key] ?? 15 : 15;
  return base * integrationShare(lane, settings);
}

function sortSnapshots(snaps: ProgressSnapshot[]): ProgressSnapshot[] {
  return [...snaps].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

function positiveDelta(a: number, b: number, total: number): number {
  const raw = b - a;
  if (raw < 0) return 0;
  if (raw > total) return total - a; // flag above total elsewhere
  return raw;
}

interface BookRateMetrics {
  positivePages: number;
  totalOnHours: number;
  participatedOnHours: number;
  intervals: number;
  positiveIntervals: number;
  pageJumps: number;
  firstDate: string;
  lastDate: string;
}

function computeBookMetrics(
  book: Book,
  snapshots: ProgressSnapshot[],
  settings: ProjectionSettings,
  sessions: ReadingSession[] = [],
): BookRateMetrics {
  const sessionRows = sessions.filter((session) =>
    session.bookId.replaceAll("-", "") === book.id.replaceAll("-", "")
    && (session.pageDelta ?? 0) > 0
    && session.minutes > 0);
  if (sessionRows.length > 0) {
    const dates = sessionRows.map((session) => session.date).filter(Boolean).sort();
    const firstDate = dates[0] ?? "";
    const lastDate = dates.at(-1) ?? "";
    const positivePages = sessionRows.reduce((sum, session) => sum + Math.max(0, session.pageDelta ?? 0), 0);
    const participatedOnHours = sessionRows.reduce((sum, session) => sum + session.minutes / 60, 0);
    const scheduledHours = firstDate && lastDate
      ? getScheduledHoursBetween(
        fromZonedTime(`${firstDate}T00:00:00`, settings.timeZone),
        fromZonedTime(`${lastDate}T00:00:00`, settings.timeZone),
        book.lane,
        settings,
        false,
      )
      : 0;
    const intervals = new Set(dates).size;
    return {
      positivePages,
      totalOnHours: Math.max(participatedOnHours, scheduledHours),
      participatedOnHours,
      intervals,
      positiveIntervals: intervals,
      pageJumps: 0,
      firstDate,
      lastDate,
    };
  }

  const sorted = sortSnapshots(snapshots.filter((s) => s.bookId === book.id));
  let positivePages = 0;
  let totalOnHours = 0;
  let participatedOnHours = 0;
  let intervals = 0;
  let positiveIntervals = 0;
  let pageJumps = 0;
  let firstDate = "";
  let lastDate = "";

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const cur = sorted[i];
    const delta = positiveDelta(prev.currentPage, cur.currentPage, book.totalPages);
    const curDate = fromZonedTime(`${cur.date}T00:00:00`, settings.timeZone);
    const prevDate = fromZonedTime(`${prev.date}T00:00:00`, settings.timeZone);
    const start = addDays(prevDate, 1);

    if (start > curDate) continue;

    if (!firstDate) firstDate = prev.date;
    lastDate = cur.date;

    const hours = getScheduledHoursBetween(start, curDate, book.lane, settings, false);
    if (hours <= 0) continue;

    totalOnHours += hours;
    intervals++;
    positivePages += delta;
    if (delta > 0) {
      positiveIntervals++;
      participatedOnHours += hours;
    }
    if (cur.currentPage > book.totalPages) pageJumps++;
  }

  return { positivePages, totalOnHours, participatedOnHours, intervals, positiveIntervals, pageJumps, firstDate, lastDate };
}

function laneMetrics(lane: Lane, books: Book[], allSnapshots: ProgressSnapshot[], settings: ProjectionSettings, sessions: ReadingSession[]): BookRateMetrics {
  let m: BookRateMetrics = { positivePages: 0, totalOnHours: 0, participatedOnHours: 0, intervals: 0, positiveIntervals: 0, pageJumps: 0, firstDate: "", lastDate: "" };
  for (const b of books.filter((b) => b.lane === lane)) {
    const bm = computeBookMetrics(b, allSnapshots, settings, sessions);
    m.positivePages += bm.positivePages;
    m.totalOnHours += bm.totalOnHours;
    m.participatedOnHours += bm.participatedOnHours;
    m.intervals += bm.intervals;
    m.positiveIntervals += bm.positiveIntervals;
    m.pageJumps += bm.pageJumps;
    if (!m.firstDate || bm.firstDate < m.firstDate) m.firstDate = bm.firstDate;
    if (bm.lastDate > m.lastDate) m.lastDate = bm.lastDate;
  }
  return m;
}

function buildRate(
  pages: number,
  hours: number,
  intervals: number,
  source: Rate["source"],
  samplePeriod: string,
  exposure: number,
  fallback: number,
  confidence: Rate["confidence"],
  fallbackContributes: boolean,
): Rate {
  const rate = hours > 0 ? pages / hours : fallback;
  const safe = Math.max(0, rate);
  return {
    pagesPerHour: safe,
    source,
    samplePeriod,
    pagesObserved: pages,
    exposureHours: exposure,
    intervals,
    confidence,
    trend: 0,
    fallbackContributes,
  };
}

function determineConfidence(metrics: BookRateMetrics, thresholds: ConfidenceThresholds): Rate["confidence"] {
  if (metrics.participatedOnHours >= thresholds.highConfidenceHours && metrics.positiveIntervals >= thresholds.highConfidenceIntervals) return "high";
  if (metrics.participatedOnHours >= thresholds.minExposureHours && metrics.intervals >= thresholds.minUsableIntervals) return "medium";
  return "low";
}

function weightedBlend(bookRate: number, bookHours: number, laneRate: number, laneHours: number, fallback: number): number {
  const total = bookHours + laneHours;
  if (total === 0) return fallback;
  return (bookRate * bookHours + laneRate * laneHours) / total;
}

export function getBookRate(
  book: Book,
  books: Book[],
  snapshots: ProgressSnapshot[],
  settings: ProjectionSettings,
  mode: "Current Pattern" | "Full Schedule",
  sessions: ReadingSession[] = [],
): Rate {
  const fb = fallbackRate(book.lane, settings);
  const metrics = computeBookMetrics(book, snapshots, settings, sessions);
  const lane = laneMetrics(book.lane, books, snapshots, settings, sessions);

  const isFull = mode === "Full Schedule";
  const hours = isFull ? metrics.participatedOnHours : metrics.totalOnHours;
  const pages = metrics.positivePages;

  const confidence = determineConfidence(metrics, settings.confidenceThresholds);
  const samplePeriod = metrics.firstDate && metrics.lastDate ? `${metrics.firstDate} → ${metrics.lastDate}` : "No data";

  const bookObserved = hours > 0 ? pages / hours : 0;

  const laneHours = isFull ? lane.participatedOnHours : lane.totalOnHours;
  const laneObserved = laneHours > 0 ? lane.positivePages / laneHours : 0;

  const hasBookEvidence = metrics.intervals >= settings.confidenceThresholds.minUsableIntervals;
  const hasLaneEvidence = lane.intervals >= settings.confidenceThresholds.minUsableIntervals;

  if (hasBookEvidence) {
    if (confidence === "high") {
      return buildRate(pages, hours, metrics.intervals, "Observed", samplePeriod, hours, fb, confidence, false);
    }
    const blended = weightedBlend(bookObserved, hours, laneObserved, laneHours, fb);
    return buildRate(pages, hours, metrics.intervals, "Blended", samplePeriod, hours, fb, "medium", !hasLaneEvidence);
  }

  if (hasLaneEvidence) {
    return buildRate(lane.positivePages, laneHours, lane.intervals, "Lane average", samplePeriod, laneHours, fb, "medium", true);
  }

  if (metrics.intervals > 0) {
    const blended = weightedBlend(bookObserved, hours, laneObserved, laneHours, fb);
    return buildRate(pages, hours, metrics.intervals, "Learning your pace", samplePeriod, hours, fb, "low", true);
  }

  return buildRate(0, 0, 0, "Cold-start fallback", "No sample", 0, fb, "low", true);
}

export function getAllRates(
  books: Book[],
  snapshots: ProgressSnapshot[],
  settings: ProjectionSettings,
  mode: "Current Pattern" | "Full Schedule",
  sessions: ReadingSession[] = [],
): Record<string, Rate> {
  const out: Record<string, Rate> = {};
  for (const b of books) {
    out[b.id] = getBookRate(b, books, snapshots, settings, mode, sessions);
  }
  return out;
}
