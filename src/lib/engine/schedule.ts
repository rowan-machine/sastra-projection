import { Book, DaySchedule, Lane, ProjectionSettings, ScheduleBlock } from "../types";
import { addDays } from "date-fns";
import { getCycleDay, getZonedDayStart } from "./cycle";

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function isOnDay(date: Date, settings: ProjectionSettings): boolean {
  return getCycleDay(settings.anchorDate, date, settings.timeZone, settings.onDays, settings.restDays).isOn;
}

export function getWeekdayIndex(date: Date, timeZone: string): number {
  const start = getZonedDayStart(date, timeZone);
  return start.getDay();
}

export type WeekendStrategy = "Quest and History" | "Balanced" | "Core Śāstra";

function baseWeekdayBlocks(weekday: number): ScheduleBlock[] {
  if (weekday === 1 || weekday === 3 || weekday === 4) {
    return [
      { lane: "Foundation", hours: 2.5, weekday },
      { lane: "Caitanya-caritāmṛta", hours: 0.5, weekday },
      { lane: "NOD and Companions", hours: 0.5, weekday },
      { lane: "Kṛṣṇa/Garga", hours: 0.5, weekday },
    ];
  }
  if (weekday === 2 || weekday === 5) {
    return [
      { lane: "Caitanya-caritāmṛta", hours: 0.5, weekday },
      { lane: "NOD and Companions", hours: 0.5, weekday },
      { lane: "Kṛṣṇa/Garga", hours: 0.5, weekday },
    ];
  }
  return [];
}

function weekendBlocks(weekday: number, strategy: WeekendStrategy): ScheduleBlock[] {
  const foundation: ScheduleBlock = { lane: "Foundation", hours: 1.5, weekday };
  const bio: ScheduleBlock = { lane: "Biography", hours: 1.5, weekday };

  if (strategy === "Quest and History") {
    return [
      foundation,
      bio,
      { lane: "Quest/History", hours: 1, weekday },
    ];
  }

  if (strategy === "Balanced") {
    return [
      foundation,
      bio,
      { lane: "Foundation", hours: 0.25, weekday },
      { lane: "Caitanya-caritāmṛta", hours: 0.25, weekday },
      { lane: "Quest/History", hours: 0.5, weekday },
    ];
  }

  // Core Śāstra
  return [
    foundation,
    bio,
    { lane: "Foundation", hours: 0.5, weekday },
    { lane: "Caitanya-caritāmṛta", hours: 0.5, weekday },
  ];
}

export function getDaySchedule(
  date: Date,
  settings: ProjectionSettings,
  books: Book[],
  bgReviewActive = false,
): DaySchedule {
  const { cycleDay, isOn } = getCycleDay(
    settings.anchorDate,
    date,
    settings.timeZone,
    settings.onDays,
    settings.restDays,
  );
  const weekday = getWeekdayIndex(date, settings.timeZone);
  let blocks: ScheduleBlock[] = [];

  if (isOn) {
    if (weekday === 0 || weekday === 6) {
      blocks = weekendBlocks(weekday, settings.weekendStrategy);
    } else {
      blocks = baseWeekdayBlocks(weekday);
    }
  }

  if (bgReviewActive && isOn && (weekday === 1 || weekday === 3 || weekday === 4 || weekday === 6 || weekday === 0)) {
    blocks = blocks.map((b) => {
      if (b.lane === "Foundation") {
        const newHours = weekday === 1 || weekday === 3 || weekday === 4 ? 2 : 1.5;
        return { ...b, hours: newHours, title: b.title };
      }
      return b;
    });
    const reviewHours = weekday === 1 || weekday === 3 || weekday === 4 ? 0.5 : 0;
    if (reviewHours > 0) {
      blocks.push({ lane: "Foundation", hours: reviewHours, weekday, title: "BG review" });
    }
  }

  return {
    date: date.toISOString().slice(0, 10),
    cycleDay,
    isOn,
    weekday,
    blocks,
  };
}

export function sumBlocks(blocks: ScheduleBlock[]): number {
  return blocks.reduce((sum, b) => sum + b.hours, 0);
}

export function hoursByLane(blocks: ScheduleBlock[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const b of blocks) {
    out[b.lane] = (out[b.lane] || 0) + b.hours;
  }
  return out;
}

export function getScheduledHoursBetween(
  start: Date,
  end: Date,
  lane: Lane,
  settings: ProjectionSettings,
  countRest = false,
): number {
  let total = 0;
  let cur = getZonedDayStart(start, settings.timeZone);
  const endDay = getZonedDayStart(end, settings.timeZone);
  while (cur <= endDay) {
    const sched = getDaySchedule(cur, settings, [], false);
    if (countRest || sched.isOn) {
      total += sched.blocks.filter((b) => b.lane === lane).reduce((s, b) => s + b.hours, 0);
    }
    cur = addDays(cur, 1);
  }
  return total;
}
