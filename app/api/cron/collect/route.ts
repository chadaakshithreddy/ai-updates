import { NextResponse } from "next/server";
import { collectNews } from "@/lib/ingest";
import { isCronAuthorized } from "@/lib/publish-policy";

export const runtime = "nodejs";
export const maxDuration = 300;

async function handle(request: Request) {
  if (!isCronAuthorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    const result = await collectNews("scheduler");
    return NextResponse.json(result, { status: result.skipped ? 409 : 200 });
  } catch (error) {
    console.error("Scheduled collection failed:", error);
    return NextResponse.json({ error: "Collection failed. Check the server logs for details." }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
