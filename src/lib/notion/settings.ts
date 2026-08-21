import { ProjectionSettings, WeeklyScheduleBlock } from "../types";
import { getNotionClient } from "./client";
import { getPageProperty, getPropertyMap } from "./adapter";
import { NOTION_DATABASE_IDS } from "../config";
import { defaultSettings } from "../fixtures/fixture";
import { DEFAULT_TIME_ZONE } from "../config";

function safeJson<T>(value: string | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export async function fetchSettings(): Promise<ProjectionSettings> {
  const client = getNotionClient();
  if (!client || !NOTION_DATABASE_IDS.settings) {
    return defaultSettings;
  }

  const map = getPropertyMap(process.env.NOTION_PROPERTY_MAP);
  const res: any = await client.databases.query({
    database_id: NOTION_DATABASE_IDS.settings,
    page_size: 1,
  });
  const page = res.results?.[0];
  if (!page) return defaultSettings;

  const rawWeekly = String(getPageProperty(page, "Weekly schedule blocks") ?? "");
  const weekly: WeeklyScheduleBlock[] = rawWeekly ? safeJson(rawWeekly, []) : defaultSettings.weeklySchedule;

  return {
    id: page.id,
    timeZone: String(getPageProperty(page, map.timeZone) ?? DEFAULT_TIME_ZONE),
    anchorDate: String(getPageProperty(page, map.anchorDate) ?? defaultSettings.anchorDate),
    onDays: Number(getPageProperty(page, map.onDays) ?? defaultSettings.onDays),
    restDays: Number(getPageProperty(page, map.restDays) ?? defaultSettings.restDays),
    weeklySchedule: weekly,
    weekendStrategy: (String(getPageProperty(page, map.weekendStrategy) ?? defaultSettings.weekendStrategy) as any),
    laneQueueMappings: safeJson(String(getPageProperty(page, map.laneQueueMappings) ?? ""), defaultSettings.laneQueueMappings),
    biographyReplacementStrategy: (String(getPageProperty(page, map.biographyReplacementStrategy) ?? defaultSettings.biographyReplacementStrategy) as any),
    releasedHourRules: safeJson(String(getPageProperty(page, map.releasedHourRules) ?? ""), defaultSettings.releasedHourRules),
    coldStartFallbacks: safeJson(String(getPageProperty(page, map.coldStartFallbacks) ?? ""), defaultSettings.coldStartFallbacks),
    coldStartIntegration: safeJson(String(getPageProperty(page, map.coldStartIntegration) ?? ""), defaultSettings.coldStartIntegration),
    confidenceThresholds: safeJson(String(getPageProperty(page, map.confidenceThresholds) ?? ""), defaultSettings.confidenceThresholds),
    recencyWindowCycles: Number(getPageProperty(page, map.recencyWindowCycles) ?? defaultSettings.recencyWindowCycles),
    bgReviewHours: Number(getPageProperty(page, map.bgReviewHours) ?? defaultSettings.bgReviewHours),
    notionPropertyMap: getPropertyMap(process.env.NOTION_PROPERTY_MAP),
  };
}
