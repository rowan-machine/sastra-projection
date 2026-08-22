export interface NotionPropertyMap {
  title: string;
  status: string;
  currentPage: string;
  totalPages: string;
  lane: string;
  queueGroup: string;
  projectionOrder: string;
  series: string;
  volumeOrder: string;
  cover: string;
  startedAt: string;
  completedAt: string;
  includeInProjections: string;
  location: string;
  releaseGroup: string;
  replacementGroup: string;
  snapshotDate: string;
  capturedAt: string;
  bookRelation: string;
  bookTitle: string;
  source: string;
  snapshotKey: string;
  timeZone: string;
  anchorDate: string;
  onDays: string;
  restDays: string;
  weekendStrategy: string;
  bgReviewHours: string;
  coldStartFallbacks: string;
  coldStartIntegration: string;
  confidenceThresholds: string;
  recencyWindowCycles: string;
  biographyReplacementStrategy: string;
  releasedHourRules: string;
  laneQueueMappings: string;
}

export const DEFAULT_NOTION_PROPERTY_MAP: NotionPropertyMap = {
  title: "Title",
  status: "Status",
  currentPage: "Current Page",
  totalPages: "Total Pages",
  lane: "Lane",
  queueGroup: "Queue Group",
  projectionOrder: "Projection Order",
  series: "Series",
  volumeOrder: "Volume/Canto Order",
  cover: "Cover",
  startedAt: "Started date",
  completedAt: "Completed date",
  includeInProjections: "Include in Projections",
  location: "Current location / chapter",
  releaseGroup: "Release group",
  replacementGroup: "Replacement group",
  snapshotDate: "Snapshot Date",
  capturedAt: "Captured At",
  bookRelation: "Book",
  bookTitle: "Book title",
  source: "Source",
  snapshotKey: "Snapshot key",
  timeZone: "Time zone",
  anchorDate: "Cycle anchor date",
  onDays: "ON-day count",
  restDays: "REST-day count",
  weekendStrategy: "Default weekend strategy",
  bgReviewHours: "BG review estimated effort",
  coldStartFallbacks: "Cold-start fallback rates",
  coldStartIntegration: "Cold-start study-integration shares",
  confidenceThresholds: "Pace confidence thresholds",
  recencyWindowCycles: "Recency window",
  biographyReplacementStrategy: "Biography replacement strategy",
  releasedHourRules: "Released-hour allocation rules",
  laneQueueMappings: "Lane and queue mappings",
};

export function getPropertyMap(env?: string): NotionPropertyMap {
  if (!env) return DEFAULT_NOTION_PROPERTY_MAP;
  try {
    const parsed = JSON.parse(env);
    return { ...DEFAULT_NOTION_PROPERTY_MAP, ...parsed };
  } catch {
    return DEFAULT_NOTION_PROPERTY_MAP;
  }
}

const ALIASES: Record<string, string[]> = {
  Title: ["Book Title", "Name", "Book"],
  Status: ["State", "Book status", "Book Status"],
  "Current Page": ["Page", "CurrentPage", "Current page", "Current"],
  "Total Pages": ["Total", "TotalPages", "Total page", "Pages"],
  Lane: ["Lane Override", "Category", "Group", "Tag", "Book lane", "Target lane"],
  "Queue Group": ["Queue", "Queue group", "Group"],
  "Projection Order": ["Sequence", "Order", "Queue order", "Queue Order"],
  Series: ["Book series", "Book Series", "Collection"],
  "Volume/Canto Order": ["Volume", "Canto", "Volume order", "Canto order", "Volume Order", "Canto Order"],
  Cover: ["Image", "Book cover", "Book Cover"],
  "Started date": ["Start Date", "Started", "Started at", "Started At"],
  "Completed date": ["Completion Date", "Completed", "Completed at", "Completed At", "Finished"],
  "Include in Projections": ["Project", "Include", "Include in projections"],
  "Current location / chapter": ["Current Location", "Location", "Chapter", "Current location", "Current chapter"],
  "Release group": ["Release", "Release group", "Release To"],
  "Replacement group": ["Replacement", "Replacement group"],
  "Snapshot Date": ["Date", "Snapshot date"],
  "Captured At": ["Captured", "Captured at"],
  Book: ["Book relation", "Book ID", "Book relation"],
  "Book title": ["Book title", "Book Title"],
  Source: ["Source"],
  "Snapshot key": ["Snapshot key", "Key"],
  "Time zone": ["Time zone", "Timezone", "Time Zone"],
  "Cycle anchor date": ["Anchor", "Anchor date", "Cycle anchor"],
  "ON-day count": ["ON days", "On days"],
  "REST-day count": ["REST days", "Rest days"],
  "Default weekend strategy": ["Weekend strategy", "Weekend"],
  "BG review estimated effort": ["BG review", "Review hours"],
  "Cold-start fallback rates": ["Fallback rates", "Fallbacks"],
  "Cold-start study-integration shares": ["Integration shares", "Study integration"],
  "Pace confidence thresholds": ["Confidence thresholds", "Thresholds"],
  "Recency window": ["Recency"],
  "Biography replacement strategy": ["Biography strategy"],
  "Released-hour allocation rules": ["Release rules", "Released hour rules"],
  "Lane and queue mappings": ["Lane mappings", "Queue mappings"],
  "Weekly schedule blocks": ["Schedule blocks", "Weekly blocks"],
  "Timer minutes": ["Actual New Reading Minutes", "Duration in Minutes", "Minutes", "Duration", "Time", "Timer"],
  "Page start": ["Start Location", "Page Start", "Start", "Start page", "Start Page"],
  "Page end": ["End Location", "Page End", "End", "End page", "End Page"],
  "Page delta": ["Pages Read", "Page Delta", "Delta", "Pages"],
  "Session completed": ["Session Complete", "Completed", "Done", "Full block", "Session completed"],
  "Session type": ["Session Type", "Type", "Kind", "Method"],
};

export function getPageProperty(page: any, propertyName: string): any {
  const names = [propertyName, ...(ALIASES[propertyName] || [])];
  let prop: any;
  for (const name of names) {
    prop = page.properties?.[name];
    if (prop) break;
  }
  if (!prop) return undefined;

  switch (prop.type) {
    case "title":
      return prop.title?.[0]?.plain_text ?? "";
    case "rich_text":
      return prop.rich_text?.[0]?.plain_text ?? "";
    case "number":
      return prop.number;
    case "select":
      return prop.select?.name ?? "";
    case "multi_select":
      return prop.multi_select?.map((s: any) => s.name) ?? [];
    case "checkbox":
      return prop.checkbox;
    case "date":
      return prop.date?.start ?? "";
    case "relation":
      return prop.relation?.[0]?.id ?? "";
    case "files":
      return prop.files?.[0]?.external?.url ?? prop.files?.[0]?.file?.url ?? "";
    case "formula":
      return prop.formula?.number ?? prop.formula?.string ?? "";
    case "rollup":
      return prop.rollup?.number ?? 0;
    default:
      return undefined;
  }
}
