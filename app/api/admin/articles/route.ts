import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { validateHttpLink } from "@/lib/urls";
import { buildArticleDraft, ManualArticleSchema } from "@/lib/admin-logic";

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) return NextResponse.json({ error: "Admin authorization required." }, { status: auth.reason === "not_configured" ? 503 : 401 });
  let input: unknown;
  try { input = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = ManualArticleSchema.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: "Article fields are invalid.", details: parsed.error.flatten() }, { status: 400 });
  const canonicalUrl = validateHttpLink(parsed.data.canonical_url);
  if (!canonicalUrl) return NextResponse.json({ error: "An HTTPS source URL is required." }, { status: 400 });
  const { data, error } = await auth.service.from("articles").insert(buildArticleDraft({
    ...parsed.data, canonical_url: canonicalUrl
  })).select("id, slug, status").single();
  if (error) {
    console.error("Admin article create failed:", error);
    return NextResponse.json({ error: "Could not create article." }, { status: 500 });
  }
  return NextResponse.json(data, { status: 201 });
}
