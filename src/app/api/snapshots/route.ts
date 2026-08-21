import { NextRequest, NextResponse } from "next/server";
import { fetchBooks } from "../../../lib/notion/books";
import { fetchSettings } from "../../../lib/notion/settings";
import { ensureTodaySnapshot } from "../../../lib/notion/progress";
import { SNAPSHOT_SECRET } from "../../../lib/config";

export async function POST(request: NextRequest) {
  const auth = request.headers.get("Authorization") ?? "";
  if (SNAPSHOT_SECRET && auth !== `Bearer ${SNAPSHOT_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [books, settings] = await Promise.all([fetchBooks(), fetchSettings()]);
    const result = await ensureTodaySnapshot(books, settings);
    return NextResponse.json({ ok: true, message: result });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
