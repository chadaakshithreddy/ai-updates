import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { collectNews } from "@/lib/ingest";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST() {
  const auth = await requireAdmin();
  if (!auth.authorized) return NextResponse.json({ error: "Admin authorization required." }, { status: auth.reason === "not_configured" ? 503 : 401 });
  try {
    return NextResponse.json(await collectNews(`admin:${auth.user.id}`));
  } catch (error) {
    console.error("Manual collection failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Collection failed." }, { status: 500 });
  }
}
