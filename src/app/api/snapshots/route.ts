import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { ok: false, error: "This projection app is read-only; snapshots come from Reading Sessions." },
    { status: 405, headers: { Allow: "GET" } },
  );
}
