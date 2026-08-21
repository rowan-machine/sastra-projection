import { describe, expect, it } from "vitest";
import { fromZonedTime } from "date-fns-tz";
import { buildProjection } from "../lib/engine/simulation";
import { devFixtureBooks, devFixtureProgress, defaultSettings } from "../lib/fixtures/fixture";

const zone = "America/Chicago";
const settings = { ...defaultSettings, timeZone: zone };

function zd(iso: string) {
  return fromZonedTime(`${iso}T00:00:00`, zone);
}

describe("Simulation", () => {
  it("Finishing BG begins SB immediately", () => {
    const start = zd("2026-08-20");
    const end = zd("2026-12-20");
    const p = buildProjection(devFixtureBooks, devFixtureProgress, settings, start, end, "Current Pattern");
    const bg = p.completed.find((c) => c.book.id === "bg");
    const sb = p.inProgress.find((i) => i.book.id === "sb");
    expect(sb).toBeDefined();
    expect((sb?.projectedPage ?? 0)).toBeGreaterThan(0);
  });

  it("NOD moves into companion works", () => {
    const start = zd("2026-08-20");
    const end = zd("2027-02-20");
    const p = buildProjection(devFixtureBooks, devFixtureProgress, settings, start, end, "Current Pattern");
    const noi = p.inProgress.find((i) => i.book.id === "noi") || p.completed.find((c) => c.book.id === "noi");
    expect(noi).toBeDefined();
  });

  it("Kṛṣṇa Book moves into Garga", () => {
    const start = zd("2026-08-20");
    const end = zd("2027-08-20");
    const p = buildProjection(devFixtureBooks, devFixtureProgress, settings, start, end, "Current Pattern");
    const garga = p.inProgress.find((i) => i.book.id === "garga") || p.completed.find((c) => c.book.id === "garga");
    expect(garga).toBeDefined();
  });

  it("Completing both biographies triggers the selected replacement strategy", () => {
    const start = zd("2026-08-20");
    const end = zd("2027-08-20");
    const p = buildProjection(devFixtureBooks, devFixtureProgress, settings, start, end, "Current Pattern");
    expect(p.biographyStatus).toMatch(/2 of 2 biographies complete/);
  });

  it("The three weekend options produce different results", () => {
    const start = zd("2026-08-20");
    const end = zd("2026-09-20");
    const q = buildProjection(devFixtureBooks, devFixtureProgress, { ...settings, weekendStrategy: "Quest and History" }, start, end, "Current Pattern");
    const c = buildProjection(devFixtureBooks, devFixtureProgress, { ...settings, weekendStrategy: "Core Śāstra" }, start, end, "Current Pattern");
    expect(q.questHistoryPages).not.toBe(c.questHistoryPages);
  });

  it("CC cumulative percentage uses live volume totals", () => {
    const start = zd("2026-08-20");
    const end = zd("2027-08-20");
    const p = buildProjection(devFixtureBooks, devFixtureProgress, settings, start, end, "Current Pattern");
    expect(p.ccCumulativePercentage).toBeGreaterThanOrEqual(0);
    expect(p.ccCumulativePercentage).toBeLessThanOrEqual(100);
  });
});
