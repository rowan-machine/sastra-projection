import { describe, expect, it } from "vitest";
import { fromZonedTime } from "date-fns-tz";
import { getDaySchedule, sumBlocks } from "../lib/engine/schedule";
import { defaultSettings } from "../lib/fixtures/fixture";

const zone = "America/Chicago";
const settings = { ...defaultSettings, timeZone: zone };

function zd(iso: string) {
  return fromZonedTime(`${iso}T00:00:00`, zone);
}

describe("Schedule", () => {
  it("Monday/Wednesday/Thursday total 4 hours when ON", () => {
    const mon = sumBlocks(getDaySchedule(zd("2026-08-24"), settings, [], false).blocks);
    const wed = sumBlocks(getDaySchedule(zd("2026-08-26"), settings, [], false).blocks);
    const thu = sumBlocks(getDaySchedule(zd("2026-08-27"), settings, [], false).blocks);
    expect(mon).toBeCloseTo(4);
    expect(wed).toBeCloseTo(4);
    expect(thu).toBeCloseTo(4);
  });

  it("Tuesday/Friday total 1.5 hours when ON", () => {
    const tue = sumBlocks(getDaySchedule(zd("2026-08-25"), settings, [], false).blocks);
    const fri = sumBlocks(getDaySchedule(zd("2026-08-28"), settings, [], false).blocks);
    expect(tue).toBeCloseTo(1.5);
    expect(fri).toBeCloseTo(1.5);
  });

  it("Saturday/Sunday total 4 hours when ON", () => {
    const sat = sumBlocks(getDaySchedule(zd("2026-08-29"), settings, [], false).blocks);
    const sun = sumBlocks(getDaySchedule(zd("2026-08-30"), settings, [], false).blocks);
    expect(sat).toBeCloseTo(4);
    expect(sun).toBeCloseTo(4);
  });

  it("A full active week totals 23 hours", () => {
    const days = ["2026-08-24", "2026-08-25", "2026-08-26", "2026-08-27", "2026-08-28", "2026-08-29", "2026-08-30"];
    const total = days.reduce((s, d) => s + sumBlocks(getDaySchedule(zd(d), settings, [], false).blocks), 0);
    expect(total).toBeCloseTo(23);
  });

  it("Each weekend option preserves 4 hours per day", () => {
    for (const w of ["Quest and History", "Balanced", "Core Śāstra"]) {
      const s = { ...settings, weekendStrategy: w as any };
      const sat = sumBlocks(getDaySchedule(zd("2026-08-29"), s, [], false).blocks);
      expect(sat).toBeCloseTo(4);
    }
  });

  it("Simulates daily hours, not weekly average", () => {
    const sat = getDaySchedule(zd("2026-08-29"), settings, [], false);
    expect(sat.blocks.some((b) => b.lane === "Biography")).toBe(true);
  });
});
