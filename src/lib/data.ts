import { Book, ProgressSnapshot, ProjectionSettings } from "./types";
import { fetchBooks } from "./notion/books";
import { fetchSettings } from "./notion/settings";
import { fetchProgressHistory, ensureTodaySnapshot } from "./notion/progress";

export interface DashboardData {
  books: Book[];
  snapshots: ProgressSnapshot[];
  settings: ProjectionSettings;
  syncStatus: string;
  dataHealth: string[];
  asOf: string;
}

function checkDataHealth(books: Book[]): string[] {
  const warnings: string[] = [];
  const orders = new Set<string>();
  for (const b of books) {
    if (!b.totalPages) warnings.push(`${b.title}: missing total pages`);
    if (b.currentPage > b.totalPages) warnings.push(`${b.title}: current page exceeds total`);
    if (b.currentPage < 0) warnings.push(`${b.title}: invalid current page`);
    if (b.conflict) warnings.push(`${b.title}: ${b.conflict}`);
    if (!b.lane) warnings.push(`${b.title}: missing lane`);
    if (b.projectionOrder === undefined) warnings.push(`${b.title}: missing projection order`);
    if (b.projectionOrder !== undefined) {
      const o = `${b.lane}-${b.projectionOrder}`;
      if (orders.has(o)) warnings.push(`${b.title}: duplicate projection order ${b.projectionOrder} in ${b.lane}`);
      orders.add(o);
    }
  }
  return warnings;
}

export async function getDashboardData(): Promise<DashboardData> {
  const [books, settings, history] = await Promise.all([
    fetchBooks(),
    fetchSettings(),
    fetchProgressHistory(),
  ]);

  const syncMsg = await ensureTodaySnapshot(books, settings);
  const asOf = new Date().toISOString();

  return {
    books,
    snapshots: history,
    settings,
    syncStatus: syncMsg,
    dataHealth: checkDataHealth(books),
    asOf,
  };
}
