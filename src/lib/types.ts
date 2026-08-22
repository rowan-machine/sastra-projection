export type Lane =
  | "Foundation"
  | "Caitanya-caritāmṛta"
  | "NOD and Companions"
  | "Kṛṣṇa/Garga"
  | "Biography"
  | "Quest/History";

export type BookStatus = "Not Started" | "In Progress" | "Completed" | "Paused";

export interface Book {
  id: string;
  title: string;
  status: BookStatus;
  currentPage: number;
  totalPages: number;
  totalPagesSource?: "notion" | "projection estimate";
  lane: Lane;
  queueGroup?: string;
  projectionOrder?: number;
  series?: string;
  volumeOrder?: number;
  cover?: string;
  startedAt?: string;
  completedAt?: string;
  includeInProjections: boolean;
  location?: string;
  releaseGroup?: string;
  replacementGroup?: string;
  currentPercentage: number;
  conflict?: string;
  warnings: string[];
}

export interface ProgressSnapshot {
  id: string;
  date: string;
  capturedAt: string;
  bookId: string;
  title: string;
  currentPage: number;
  totalPages: number;
  status: BookStatus;
  lane: Lane;
  queueGroup?: string;
  source: "notion" | "fixture" | "manual";
  key: string;
}

export interface WeeklyScheduleBlock {
  weekday: number;
  lane: Lane;
  hours: number;
}

export interface ColdStartFallbacks {
  "Foundation/SB": number;
  "Caitanya-caritāmṛta": number;
  "Nectar of Devotion": number;
  "Lighter companion works": number;
  "Kṛṣṇa/Garga": number;
  Biography: number;
  "Quest/History": number;
}

export interface StudyIntegration {
  Foundation: number;
  broad: number;
  Biography: number;
  "Quest/History": number;
}

export interface ConfidenceThresholds {
  minUsableIntervals: number;
  minExposureHours: number;
  highConfidenceHours: number;
  highConfidenceIntervals: number;
}

export interface ProjectionSettings {
  id?: string;
  timeZone: string;
  anchorDate: string;
  onDays: number;
  restDays: number;
  weeklySchedule: WeeklyScheduleBlock[];
  weekendStrategy: "Quest and History" | "Balanced" | "Core Śāstra";
  laneQueueMappings: Record<string, string>;
  biographyReplacementStrategy:
    | "default CC/Quest"
    | "next biography"
    | "Foundation/CC split";
  releasedHourRules: Record<string, string>;
  coldStartFallbacks: ColdStartFallbacks;
  coldStartIntegration: StudyIntegration;
  confidenceThresholds: ConfidenceThresholds;
  recencyWindowCycles: number;
  bgReviewHours: number;
  notionPropertyMap?: import("./notion/adapter").NotionPropertyMap;
}

export interface ReadingSession {
  id: string;
  bookId: string;
  lane: Lane;
  date: string;
  minutes: number;
  pageStart?: number;
  pageEnd?: number;
  pageDelta?: number;
  completed: boolean;
  type: "timer" | "manual";
}

export interface DaySchedule {
  date: string;
  cycleDay: number;
  isOn: boolean;
  weekday: number;
  blocks: ScheduleBlock[];
}

export interface ScheduleBlock {
  lane: Lane;
  hours: number;
  weekday: number;
  title?: string;
  bookId?: string;
}

export interface Rate {
  pagesPerHour: number;
  source: "Observed" | "Blended" | "Lane average" | "Cold-start fallback" | "Learning your pace";
  samplePeriod: string;
  pagesObserved: number;
  exposureHours: number;
  intervals: number;
  confidence: "high" | "medium" | "low";
  trend: number;
  fallbackContributes: boolean;
}

export interface Projection {
  horizonDate: string;
  onDays: number;
  restDays: number;
  scheduledHoursByLane: Record<string, number>;
  completed: BookProjection[];
  inProgress: BookProjection[];
  low: number;
  expected: number;
  high: number;
  milestones: string[];
  ccCumulativePercentage: number;
  sbCantoPosition?: string;
  nodCompanionsCompleted: number;
  krishnaGargaStatus: string;
  biographyStatus: string;
  questHistoryPages: number;
  bgReviewStatus: string;
}

export interface BookProjection {
  book: Book;
  projectedPage: number;
  projectedPercentage: number;
  low: number;
  expected: number;
  high: number;
  completedDate?: string;
  hoursAllocated: number;
  pagesGained: number;
}

export interface SimulationState {
  books: Book[];
  bookPositions: Record<string, number>;
  rates: Record<string, Rate>;
  settings: ProjectionSettings;
  startDate: string;
  endDate: string;
  mode: "Current Pattern" | "Full Schedule";
  events: string[];
  completed: string[];
  completedDates: Record<string, string>;
  hoursByLane: Record<string, number>;
}
