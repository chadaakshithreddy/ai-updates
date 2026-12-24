import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function refreshDailyEdition(db: SupabaseClient) {
  const date = new Date().toISOString().slice(0, 10);
  const { data: articles, error: articleError } = await db.from("articles")
    .select("id, title, summary, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(5);
  if (articleError) throw new Error(`Could not assemble the daily edition: ${articleError.message}`);
  if (!articles?.length) return;
  const { error } = await db.from("daily_editions").upsert({
    edition_date: date,
    title: "The AI Updates daily edition",
    summary: articles.map((article) => article.title).join(" · ").slice(0, 700),
    article_ids: articles.map((article) => article.id),
    is_published: true
  }, { onConflict: "edition_date" });
  if (error) throw new Error(`Could not save the daily edition: ${error.message}`);
}
