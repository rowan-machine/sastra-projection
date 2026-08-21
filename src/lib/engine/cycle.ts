import { differenceInCalendarDays, addDays, formatISO } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";

export function getZonedDayStart(date: Date, timeZone: string): Date {
  const zoned = toZonedTime(date, timeZone);
  const y = zoned.getFullYear();
  const m = zoned.getMonth() + 1;
  const d = zoned.getDate();
  return fromZonedTime(`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}T00:00:00`, timeZone);
}

export function getTodayDate(timeZone: string): string {
  const now = new Date();
  const zoned = toZonedTime(now, timeZone);
  const y = zoned.getFullYear();
  const m = String(zoned.getMonth() + 1).padStart(2, "0");
  const d = String(zoned.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getCycleDay(
  anchorDate: string,
  date: Date,
  timeZone: string,
  onDays: number,
  restDays: number,
): { cycleDay: number; isOn: boolean; cycleIndex: number } {
  const start = getZonedDayStart(date, timeZone);
  const anchor = fromZonedTime(`${anchorDate}T00:00:00`, timeZone);
  const days = differenceInCalendarDays(start, anchor);
  const total = onDays + restDays;
  const cycleIndex = Math.floor(days / total);
  const cycleDay = (((days % total) + total) % total) + 1;
  const isOn = cycleDay <= onDays;
  return { cycleDay, isOn, cycleIndex };
}

export function listCycleDays(
  anchorDate: string,
  start: Date,
  end: Date,
  timeZone: string,
  onDays: number,
  restDays: number,
): { date: Date; dateStr: string; cycleDay: number; isOn: boolean }[] {
  const out = [];
  let cur = getZonedDayStart(start, timeZone);
  const endDay = getZonedDayStart(end, timeZone);
  while (cur <= endDay) {
    const { cycleDay, isOn } = getCycleDay(anchorDate, cur, timeZone, onDays, restDays);
    const dateStr = cur.toISOString().slice(0, 10);
    out.push({ date: cur, dateStr, cycleDay, isOn });
    cur = addDays(cur, 1);
  }
  return out;
}

export function formatZoned(date: Date, timeZone: string): string {
  const zoned = toZonedTime(date, timeZone);
  return formatISO(zoned, { representation: "date" });
}
