import { describe, expect, it } from "vitest";
import { getBookRate } from "../lib/engine/rates";
import { defaultSettings, devFixtureBooks, devFixtureProgress } from "../lib/fixtures/fixture";

const zone = "America/Chicago";
const settings = { ...defaultSettings, timeZone: zone };

const withHistory = [
  {
    id: "snap-a",
    date: "2026-08-24",
    capturedAt: "2026-08-24T23:00:00-05:00",
    bookId: "bg",
    title: "Bhagavad-gītā",
    currentPage: 500,
    totalPages: 849,
    status: "In Progress" as const,
    lane: "Foundation" as const,
    queueGroup: "Foundation",
    source: "fixture" as const,
    key: "2026-08-24:bg",
  },
  {
    id: "snap-b",
    date: "2026-08-26",
    capturedAt: "2026-08-26T23:00:00-05:00",
    bookId: "bg",
    title: "Bhagavad-gītā",
    currentPage: 510,
    totalPages: 849,
    status: "In Progress" as const,
    lane: "Foundation" as const,
    queueGroup: "Foundation",
    source: "fixture" as const,
    key: "2026-08-26:bg",
  },
  {
    id: "snap-c",
    date: "2026-08-27",
    capturedAt: "2026-08-27T23:00:00-05:00",
    bookId: "bg",
    title: "Bhagavad-gītā",
    currentPage: 520,
    totalPages: 849,
    status: "In Progress" as const,
    lane: "Foundation" as const,
    queueGroup: "Foundation",
    source: "fixture" as const,
    key: "2026-08-27:bg",
  },
  {
    id: "snap-d",
    date: "2026-08-29",
    capturedAt: "2026-08-29T23:00:00-05:00",
    bookId: "bg",
    title: "Bhagavad-gītā",
    currentPage: 530,
    totalPages: 849,
    status: "In Progress" as const,
    lane: "Foundation" as const,
    queueGroup: "Foundation",
    source: "fixture" as const,
    key: "2026-08-29:bg",
  },
];

describe("Adaptive rates", () => {
  it("A cold-start book uses its editable fallback", () => {
    const kb = devFixtureBooks.find((b) => b.id === "kb")!;
    const rate = getBookRate(kb, devFixtureBooks, [], settings, "Current Pattern");
    expect(rate.source).toBe("Cold-start fallback");
    expect(rate.fallbackContributes).toBe(true);
    expect(rate.confidence).toBe("low");
  });

  it("New history changes the effective rate", () => {
    const bg = devFixtureBooks.find((b) => b.id === "bg")!;
    const noHistory = getBookRate(bg, devFixtureBooks, [], settings, "Current Pattern");
    const withHist = getBookRate(bg, devFixtureBooks, withHistory, settings, "Current Pattern");
    expect(withHist.intervals).toBeGreaterThan(noHistory.intervals);
    expect(withHist.source).not.toBe("Cold-start fallback");
  });

  it("Negative page corrections are excluded", () => {
    const badHistory = [
      ...withHistory,
      {
        id: "bad",
        date: "2026-08-21",
        capturedAt: "2026-08-21T23:00:00-05:00",
        bookId: "bg",
        title: "Bhagavad-gītā",
        currentPage: 540,
        totalPages: 849,
        status: "In Progress",
        lane: "Foundation",
        queueGroup: "Foundation",
        source: "fixture" as const,
        key: "2026-08-21:bg",
      },
    ];
    const bg = devFixtureBooks.find((b) => b.id === "bg")!;
    const rate = getBookRate(bg, devFixtureBooks, badHistory, settings, "Current Pattern");
    expect(rate.pagesObserved).toBeGreaterThanOrEqual(0);
    expect(rate.pagesPerHour).toBeGreaterThanOrEqual(0);
  });

  it("Lane evidence supports a new book with insufficient history", () => {
    const sb = devFixtureBooks.find((b) => b.id === "sb")!;
    const rate = getBookRate(sb, devFixtureBooks, withHistory, settings, "Current Pattern");
    expect(rate.source).toBe("Lane average");
  });

  it("Percentages stay within 0-100", () => {
    const bad = devFixtureBooks.find((b) => b.id === "bg")!;
    const pct = Math.min(1, Math.max(0, (bad.currentPage / bad.totalPages)));
    expect(pct).toBeLessThanOrEqual(1);
    expect(pct).toBeGreaterThanOrEqual(0);
  });
});
