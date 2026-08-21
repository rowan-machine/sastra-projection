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

export function getPageProperty(
  page: any,
  propertyName: string,
): any {
  const prop = page.properties?.[propertyName];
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
