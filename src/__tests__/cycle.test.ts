import { describe, expect, it } from "vitest";
import { fromZonedTime } from "date-fns-tz";
import { getCycleDay, getZonedDayStart } from "../lib/engine/cycle";
import { getDaySchedule } from "../lib/engine/schedule";
import { defaultSettings } from "../lib/fixtures/fixture";

const zone = "America/Chicago";
const anchor = "2026-08-24";

function zd(iso: string) {
  return fromZonedTime(`${iso}T00:00:00`, zone);
}

describe("Cycle", () => {
  it("Day 1 is ON", () => {
    const d = getCycleDay(anchor, zd("2026-08-24"), zone, 17, 7);
    expect(d.cycleDay).toBe(1);
    expect(d.isOn).toBe(true);
  });

  it("Day 17 is ON", () => {
    const d = getCycleDay(anchor, zd("2026-09-09"), zone, 17, 7);
    expect(d.cycleDay).toBe(17);
    expect(d.isOn).toBe(true);
  });

  it("Day 18 is REST", () => {
    const d = getCycleDay(anchor, zd("2026-09-10"), zone, 17, 7);
    expect(d.cycleDay).toBe(18);
    expect(d.isOn).toBe(false);
  });

  it("Day 24 is REST", () => {
    const d = getCycleDay(anchor, zd("2026-09-16"), zone, 17, 7);
    expect(d.cycleDay).toBe(24);
    expect(d.isOn).toBe(false);
  });

  it("Next day is Day 1", () => {
    const d = getCycleDay(anchor, zd("2026-09-17"), zone, 17, 7);
    expect(d.cycleDay).toBe(1);
    expect(d.isOn).toBe(true);
  });

  it("REST days create no reading blocks", () => {
    const sched = getDaySchedule(zd("2026-09-10"), defaultSettings, [], false);
    expect(sched.isOn).toBe(false);
    expect(sched.blocks).toHaveLength(0);
  });
});
