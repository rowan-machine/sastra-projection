import { addDays, addMonths, parseISO } from "date-fns";
import { Book, DaySchedule, Lane, Projection, ProjectionSettings, ProgressSnapshot, Rate, ReadingSession, ScheduleBlock, SimulationState } from "../types";
import { getCycleDay, getTodayDate, getZonedDayStart } from "./cycle";
import { getAllRates, getBookRate } from "./rates";
import { getDaySchedule, getWeekdayIndex } from "./schedule";

interface QueueState {
  lane: Lane;
  books: Book[];
  index: number;
  finished: boolean;
}

interface SimContext {
  start: Date;
  end: Date;
  books: Book[];
  positions: Record<string, number>;
  rates: Record<string, Rate>;
  queues: Record<string, QueueState>;
  settings: ProjectionSettings;
  mode: "Current Pattern" | "Full Schedule";
  reviewRemaining: number;
  events: string[];
  completed: string[];
  hoursByLane: Record<string, number>;
  firstEventByBook: Record<string, string>;
}

function getQueueKey(b: Book): string {
  return `${b.lane}:${b.queueGroup ?? b.lane}`;
}

function getLaneQueues(books: Book[], settings: ProjectionSettings): Record<string, QueueState> {
  const byLane: Record<string, Book[]> = {};
  for (const b of books) {
    if (!b.includeInProjections) continue;
    if (b.series === "Biography replacement" && settings.biographyReplacementStrategy !== "next biography") continue;
    const key = getQueueKey(b);
    byLane[key] = byLane[key] || [];
    byLane[key].push(b);
  }
  const queues: Record<string, QueueState> = {};
  for (const key of Object.keys(byLane)) {
    byLane[key].sort((a, b) => (a.projectionOrder ?? 0) - (b.projectionOrder ?? 0));
    queues[key] = { lane: byLane[key][0].lane, books: byLane[key], index: 0, finished: false };
  }
  return queues;
}

function activeBookForLane(queue: QueueState, positions: Record<string, number>): Book | null {
  for (let i = queue.index; i < queue.books.length; i++) {
    const b = queue.books[i];
    if (positions[b.id] < b.totalPages) return b;
    queue.index = i;
  }
  queue.finished = true;
  return null;
}

function markComplete(ctx: SimContext, b: Book, dateStr: string) {
  if (!ctx.completed.includes(b.id)) {
    ctx.completed.push(b.id);
    const when = dateStr;
    ctx.events.push(`${b.title} completed on ${when}`);
    ctx.firstEventByBook[b.id] = when;
  }
}

function releaseBlocks(hours: number, lane: Lane, settings: ProjectionSettings, weekday: number): ScheduleBlock[] {
  if (lane === "Kṛṣṇa/Garga") {
    return [{ lane: "Quest/History", hours, weekday }];
  }
  if (lane === "Biography") {
    if (settings.biographyReplacementStrategy === "next biography") {
      return [{ lane: "Biography", hours, weekday }];
    }
    if (settings.biographyReplacementStrategy === "Foundation/CC split") {
      return [
        { lane: "Foundation", hours: hours / 2, weekday },
        { lane: "Caitanya-caritāmṛta", hours: hours / 2, weekday },
      ];
    }
    // default CC/Quest
    return [
      { lane: "Caitanya-caritāmṛta", hours: hours / 2, weekday },
      { lane: "Quest/History", hours: hours / 2, weekday },
    ];
  }
  return [{ lane, hours, weekday }];
}

function processBlock(ctx: SimContext, block: ScheduleBlock, dateStr: string, depth = 0) {
  if (depth > 5) return;
  ctx.hoursByLane[block.lane] = (ctx.hoursByLane[block.lane] || 0) + block.hours;

  if (block.title === "BG review") {
    if (ctx.reviewRemaining <= 0) {
      // Review done; this time now goes to Foundation active book
      processBlock(ctx, { ...block, title: undefined }, dateStr, depth + 1);
      return;
    }
    const use = Math.min(block.hours, ctx.reviewRemaining);
    ctx.reviewRemaining -= use;
    ctx.hoursByLane["BG review"] = (ctx.hoursByLane["BG review"] || 0) + use;
    const leftover = block.hours - use;
    if (leftover > 0.0001) {
      processBlock(ctx, { ...block, hours: leftover, title: undefined }, dateStr, depth + 1);
    }
    return;
  }

  const queueKey = getQueueKey({ lane: block.lane } as Book);
  const queue = ctx.queues[queueKey];
  if (!queue) {
    // No queue for this lane (e.g., released time lands somewhere without a book)
    return;
  }

  let hours = block.hours;

  while (hours > 0.0001) {
    const b = activeBookForLane(queue, ctx.positions);
    if (!b) {
      const released = releaseBlocks(hours, block.lane, ctx.settings, block.weekday);
      for (const r of released) {
        processBlock(ctx, r, dateStr, depth + 1);
      }
      return;
    }

    const rate = ctx.rates[b.id]?.pagesPerHour ?? fallbackRate(b.lane, ctx.settings);
    const remaining = b.totalPages - ctx.positions[b.id];
    const hoursNeeded = remaining / Math.max(rate, 0.0001);

    if (hoursNeeded <= hours) {
      ctx.positions[b.id] = b.totalPages;
      markComplete(ctx, b, dateStr);
      queue.index++;
      hours -= hoursNeeded;
    } else {
      ctx.positions[b.id] += rate * hours;
      hours = 0;
    }
  }
}

function fallbackRate(lane: Lane, settings: ProjectionSettings): number {
  const key = lane === "Foundation" ? "Foundation/SB" : lane;
  const base = (settings.coldStartFallbacks as any)[key] ?? 15;
  const share = lane === "Foundation" ? settings.coldStartIntegration.Foundation :
                lane === "Biography" ? settings.coldStartIntegration.Biography :
                lane === "Quest/History" ? settings.coldStartIntegration["Quest/History"] :
                settings.coldStartIntegration.broad;
  return base * share;
}

function simulateInterval(
  books: Book[],
  snapshots: ProgressSnapshot[],
  settings: ProjectionSettings,
  start: Date,
  end: Date,
  mode: "Current Pattern" | "Full Schedule",
  baseRates?: Record<string, Rate>,
  sessions: ReadingSession[] = [],
): SimulationState {
  const rates = baseRates ?? getAllRates(books, snapshots, settings, mode, sessions);
  const positions: Record<string, number> = {};
  for (const b of books) positions[b.id] = b.currentPage;

  const ctx: SimContext = {
    start,
    end,
    books,
    positions,
    rates,
    queues: getLaneQueues(books, settings),
    settings,
    mode,
    reviewRemaining: settings.bgReviewHours,
    events: [],
    completed: [],
    hoursByLane: {},
    firstEventByBook: {},
  };

  // Trigger initial events for any already-completed books
  for (const b of books) {
    if (b.includeInProjections && b.totalPages > 0 && b.currentPage >= b.totalPages) {
      markComplete(ctx, b, start.toISOString().slice(0, 10));
    }
  }

  let cur = getZonedDayStart(start, settings.timeZone);
  const endDay = getZonedDayStart(end, settings.timeZone);
  while (cur <= endDay) {
    const dateStr = cur.toISOString().slice(0, 10);
    const sched = getDaySchedule(cur, settings, books, ctx.reviewRemaining > 0);
    for (const block of sched.blocks) {
      processBlock(ctx, block, dateStr);
    }
    cur = addDays(cur, 1);
  }

  return {
    books,
    bookPositions: ctx.positions,
    rates,
    settings,
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
    completedDates: ctx.firstEventByBook,
    mode,
    events: ctx.events,
    completed: ctx.completed,
    hoursByLane: ctx.hoursByLane,
  };
}

export function buildProjection(
  books: Book[],
  snapshots: ProgressSnapshot[],
  settings: ProjectionSettings,
  start: Date,
  end: Date,
  mode: "Current Pattern" | "Full Schedule",
  baseRates?: Record<string, Rate>,
  sessions: ReadingSession[] = [],
): Projection {
  const sim = simulateInterval(books, snapshots, settings, start, end, mode, baseRates, sessions);

  const completed: any[] = [];
  const inProgress: any[] = [];
  let totalExpected = 0;
  let totalLow = 0;
  let totalHigh = 0;

  for (const b of books.filter((b) => b.includeInProjections)) {
    const startPage = b.currentPage;
    const endPage = Math.min(sim.bookPositions[b.id], b.totalPages);
    const startPct = Math.min(1, Math.max(0, startPage / b.totalPages)) * 100;
    const endPct = Math.min(1, Math.max(0, endPage / b.totalPages)) * 100;
    const rate = sim.rates[b.id];
    const variance = rate?.confidence === "high" ? 0.08 : rate?.confidence === "medium" ? 0.15 : 0.25;
    const low = Math.max(0, endPage * (1 - variance));
    const high = Math.min(b.totalPages, endPage * (1 + variance));
    const completedDate = sim.completed.includes(b.id) ? sim.completedDates[b.id] : undefined;

    const proj = {
      book: b,
      projectedPage: Math.round(endPage),
      projectedPercentage: Math.min(100, Math.max(0, endPct)),
      low: Math.round(low),
      expected: Math.round(endPage),
      high: Math.round(high),
      completedDate,
      hoursAllocated: sim.hoursByLane[b.lane] || 0,
      pagesGained: Math.max(0, endPage - startPage),
    };

    if (sim.completed.includes(b.id) || endPage >= b.totalPages) {
      completed.push(proj);
    } else if (endPage > startPage || startPage > 0) {
      inProgress.push(proj);
    }

    totalExpected += Math.max(0, endPage - startPage);
    totalLow += Math.max(0, low - startPage);
    totalHigh += Math.max(0, high - startPage);
  }

  const onDays = countOnDays(start, end, settings);
  const totalDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const restDays = totalDays - onDays;
  const scheduledHoursByLane = sim.hoursByLane;

  const ccBooks = books.filter((b) => b.includeInProjections && b.lane === "Caitanya-caritāmṛta");
  const ccTotal = ccBooks.reduce((sum, book) => sum + book.totalPages, 0);
  const ccPosition = ccBooks.reduce((sum, book) => sum + Math.min(book.totalPages, sim.bookPositions[book.id]), 0);
  const ccPct = ccTotal > 0 ? (ccPosition / ccTotal) * 100 : 0;

  const sbBooks = books
    .filter((b) => b.includeInProjections && b.lane === "Foundation" && /^Śrīmad-Bhāgavatam/i.test(b.title))
    .sort((a, b) => (a.projectionOrder ?? 0) - (b.projectionOrder ?? 0));
  const activeSb = sbBooks.find((book) => sim.bookPositions[book.id] < book.totalPages);
  const sbCanto = activeSb
    ? `${activeSb.title.replace(/^Śrīmad-Bhāgavatam\s*[—:-]?\s*/i, "")} — page ${Math.round(sim.bookPositions[activeSb.id])} of ${activeSb.totalPages}`
    : sbBooks.length > 0 ? "complete" : "not started";

  const nodCompanions = completed.filter((p) => p.book.lane === "NOD and Companions").length;
  const krishnaGargaBooks = books.filter((b) => b.includeInProjections && b.lane === "Kṛṣṇa/Garga");
  const krishnaGargaVisible = krishnaGargaBooks.filter((b) => sim.bookPositions[b.id] > b.currentPage || b.currentPage > 0 || sim.completed.includes(b.id));
  const krishnaGarga = (krishnaGargaVisible.length > 0 ? krishnaGargaVisible : krishnaGargaBooks.slice(0, 1))
    .slice(-3)
    .map((b) => `${b.title}: ${Math.round((sim.bookPositions[b.id] / b.totalPages) * 100)}%`)
    .join("; ");
  const biographyBooks = books.filter((b) => b.includeInProjections && b.lane === "Biography"
    && (settings.biographyReplacementStrategy === "next biography" || b.series !== "Biography replacement"));
  const bioDone = biographyBooks.filter((book) => sim.bookPositions[book.id] >= book.totalPages).length;
  const bioStatus = `${bioDone} of ${biographyBooks.length} biographies complete`;
  const questPages = Math.round(
    books
      .filter((b) => b.lane === "Quest/History")
      .reduce((sum, b) => sum + Math.max(0, sim.bookPositions[b.id] - b.currentPage), 0),
  );

  const bgReviewStatus = `Remaining ${Math.max(0, sim.settings.bgReviewHours - (sim.hoursByLane["BG review"] || 0)).toFixed(1)} study hours`;

  return {
    horizonDate: end.toISOString().slice(0, 10),
    onDays,
    restDays,
    scheduledHoursByLane,
    completed,
    inProgress,
    low: Math.round(totalLow),
    expected: Math.round(totalExpected),
    high: Math.round(totalHigh),
    milestones: sim.events.slice(0, 20),
    ccCumulativePercentage: Math.min(100, Math.max(0, ccPct)),
    sbCantoPosition: sbCanto,
    nodCompanionsCompleted: nodCompanions,
    krishnaGargaStatus: krishnaGarga,
    biographyStatus: bioStatus,
    questHistoryPages: questPages,
    bgReviewStatus,
  };
}

function countOnDays(start: Date, end: Date, settings: ProjectionSettings): number {
  let count = 0;
  let cur = getZonedDayStart(start, settings.timeZone);
  const endDay = getZonedDayStart(end, settings.timeZone);
  while (cur <= endDay) {
    if (getCycleDay(settings.anchorDate, cur, settings.timeZone, settings.onDays, settings.restDays).isOn) count++;
    cur = addDays(cur, 1);
  }
  return count;
}

export function generateHorizons(
  books: Book[],
  snapshots: ProgressSnapshot[],
  settings: ProjectionSettings,
  mode: "Current Pattern" | "Full Schedule",
  sessions: ReadingSession[] = [],
): { oneMonth: Projection; sixMonths: Projection; oneYear: Projection } {
  const start = getZonedDayStart(new Date(), settings.timeZone);
  const one = addMonths(start, 1);
  const six = addMonths(start, 6);
  const year = addMonths(start, 12);

  const rates = getAllRates(books, snapshots, settings, mode, sessions);
  return {
    oneMonth: buildProjection(books, snapshots, settings, start, one, mode, rates, sessions),
    sixMonths: buildProjection(books, snapshots, settings, start, six, mode, rates, sessions),
    oneYear: buildProjection(books, snapshots, settings, start, year, mode, rates, sessions),
  };
}
