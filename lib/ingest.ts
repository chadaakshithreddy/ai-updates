import "server-only";
import { randomUUID } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/admin";
import { parseFeed } from "@/lib/feeds";
import { canonicalizeUrl, findDuplicate } from "@/lib/dedupe";
import { analyzeArticle } from "@/lib/gemini";
import { initialArticleStatus } from "@/lib/publish-policy";
import { validateExternalUrl, validateHttpLink } from "@/lib/urls";
import { refreshDailyEdition } from "@/lib/edition";

type Source = { id: string; name: string; feed_url: string };

export async function collectNews(triggeredBy = "scheduler") {
  const maxSourcesPerRun = 6;
  const maxAnalysesPerRun = 8;
  const maxItemsPerSource = 20;
  const db = createServiceClient();
  const { data: runId, error: lockError } = await db.rpc("start_collection_run", { p_triggered_by: triggeredBy });
  if (lockError) throw new Error(`Could not start collection run: ${lockError.message}`);
  if (!runId) return { skipped: true, reason: "A collection run is already active.", added: 0, reviewed: 0, errors: 0 };
  let added = 0;
  let reviewed = 0;
  let errors = 0;
  let totalAnalyses = 0;
  try {
    const { data: sources, error: sourceError } = await db
      .from("sources").select("id, name, feed_url").eq("is_enabled", true).not("feed_url", "is", null)
      .order("last_fetched_at", { ascending: true, nullsFirst: true }).limit(maxSourcesPerRun);
    if (sourceError) throw new Error(`Could not load sources: ${sourceError.message}`);
    for (const source of (sources ?? []) as Source[]) {
      if (totalAnalyses >= maxAnalysesPerRun) break;
      try {
        validateExternalUrl(source.feed_url);
        const items = await parseFeed(source.feed_url);
        let analysesThisRun = 0;
        const { data: recent, error: existingError } = await db.from("articles")
          .select("title, canonical_url").in("status", ["published", "pending_review", "draft"]).limit(1000);
        if (existingError) throw new Error(`Could not check duplicates: ${existingError.message}`);
        const known = recent ?? [];
        for (const item of items.slice(0, maxItemsPerSource)) {
          if (totalAnalyses >= maxAnalysesPerRun || analysesThisRun >= maxItemsPerSource) break;
          const safeLink = validateHttpLink(item.link);
          if (!safeLink) continue;
          item.link = canonicalizeUrl(safeLink);
          if (findDuplicate(item, known)) continue;
          const text = item.contentSnippet || item.content || "";
          if (text.trim().length < 40) {
            const { error: logError } = await db.from("automation_logs").insert({ run_id: runId, level: "warning", message: `Skipped a thin excerpt: ${item.title.slice(0, 180)}`, source_id: source.id });
            if (logError) throw new Error(`Could not log skipped feed item: ${logError.message}`);
            continue;
          }
          analysesThisRun += 1;
          totalAnalyses += 1;
          const analysis = await analyzeArticle({ title: item.title, text, source: source.name, runId, sourceId: source.id });
          const status = initialArticleStatus(analysis.relevant);
          if (!analysis.relevant) {
            const { error: relevanceLogError } = await db.from("automation_logs").insert({
              run_id: runId, source_id: source.id, level: "info",
              message: `Relevance check rejected "${item.title.slice(0, 120)}": ${analysis.relevanceReason.slice(0, 300)}`
            });
            if (relevanceLogError) throw new Error(`Could not log relevance result: ${relevanceLogError.message}`);
          }
          const slugBase = item.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 70) || "story";
          const { data: category, error: categoryError } = await db.from("categories").select("id").eq("slug", analysis.category).maybeSingle();
          if (categoryError) throw new Error(`Could not load the story category: ${categoryError.message}`);
          if (!category) throw new Error(`Story category is not configured: ${analysis.category}`);
          const sourcePublishedAt = item.isoDate && !Number.isNaN(Date.parse(item.isoDate)) ? new Date(item.isoDate).toISOString() : null;
          const imageUrl = item.enclosure?.url ? validateHttpLink(item.enclosure.url) : null;
          const { error: insertError } = await db.from("articles").insert({
            title: item.title, slug: `${slugBase}-${randomUUID().slice(0, 8)}`,
            summary: analysis.summary, explanation: analysis.explanation,
            what_happened: analysis.whatHappened, why_it_matters: analysis.whyItMatters,
            highlights: analysis.highlights, tags: item.categories || [],
            author_name: item.author || null,
            summary_origin: "ai_generated",
            canonical_url: item.link,
            source_published_at: sourcePublishedAt,
            published_at: status === "published" ? new Date().toISOString() : null,
            image_url: imageUrl, image_attribution: imageUrl ? source.name : null,
            category_id: category.id,
            source_id: source.id, status, read_time_minutes: 3
          });
          if (insertError) {
            if (insertError.code !== "23505") throw new Error(insertError.message);
            continue;
          }
          known.push({ title: item.title, canonical_url: item.link });
          added += 1;
          if (status === "pending_review") reviewed += 1;
        }
        const { error: updateError } = await db.from("sources").update({ last_fetched_at: new Date().toISOString(), last_error: null }).eq("id", source.id);
        if (updateError) throw new Error(`Could not update source status: ${updateError.message}`);
      } catch (error) {
        errors += 1;
        const message = error instanceof Error ? error.message.slice(0, 800) : "Unknown source error";
        const { error: sourceUpdateError } = await db.from("sources").update({ last_fetched_at: new Date().toISOString(), last_error: message }).eq("id", source.id);
        if (sourceUpdateError) console.error("Could not persist source error state:", sourceUpdateError.message);
        const { error: logError } = await db.from("automation_logs").insert({ run_id: runId, level: "error", message, source_id: source.id });
        if (logError) console.error("Could not persist source error log:", logError.message);
      }
    }
    await refreshDailyEdition(db);
    const { error: finishError } = await db.rpc("finish_collection_run", {
      p_run_id: runId, p_status: errors ? "completed_with_errors" : "completed",
      p_articles_added: added, p_articles_review: reviewed, p_errors: errors
    });
    if (finishError) throw new Error(`Could not finalize collection log: ${finishError.message}`);
    return { skipped: false, added, reviewed, errors };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown collection failure";
    const { error: finishError } = await db.rpc("finish_collection_run", {
      p_run_id: runId, p_status: "failed", p_articles_added: added,
      p_articles_review: reviewed, p_errors: errors + 1
    });
    if (finishError) console.error("Could not mark failed collection run:", finishError.message);
    throw new Error(message);
  }
}
