import { describe, expect, it } from "vitest";
import { fetchBooks } from "../lib/notion/books";
import { fetchSettings } from "../lib/notion/settings";
import { fetchProgressHistory } from "../lib/notion/progress";
import { getDashboardData } from "../lib/data";

describe("Data layer", () => {
  it("Fixture returns books with Current Page used over conflicting location", async () => {
    const books = await fetchBooks();
    const kb = books.find((b) => b.id === "kb")!;
    expect(kb.currentPage).toBe(50);
    expect(kb.warnings.some((w) => w.includes("conflict"))).toBe(true);
  });

  it("Default settings load when Notion is unavailable", async () => {
    const s = await fetchSettings();
    expect(s.onDays).toBe(17);
    expect(s.restDays).toBe(7);
    expect(s.timeZone).toBe("America/Chicago");
  });

  it("Progress history returns fixture snapshots", async () => {
    const snaps = await fetchProgressHistory();
    expect(snaps.length).toBeGreaterThan(0);
    expect(snaps[0].source).toBe("fixture");
  });

  it("Dashboard data does not expose credentials", async () => {
    const data = await getDashboardData();
    const serialized = JSON.stringify(data);
    expect(serialized).not.toContain(process.env.NOTION_TOKEN ?? "secret_");
  });
});
