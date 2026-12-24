import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import type { Article, ToolListing } from "@/lib/types";
import { FALLBACK_TOOLS, filterFallbackTools } from "@/lib/fallback-tools";

function isUnavailableError(error: unknown) {
  if (error instanceof TypeError) return true;
  if (!error || typeof error !== "object") return false;
  const record = error as { message?: unknown; status?: unknown };
  const message = typeof record.message === "string" ? record.message.toLowerCase() : "";
  return record.status === 0 ||
    message.includes("fetch failed") ||
    message.includes("failed to fetch") ||
    message.includes("network");
}

export async function getPublishedArticles(options: {
  category?: string;
  search?: string;
  limit?: number;
  offset?: number;
} = {}): Promise<Article[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  try {
    let query = supabase
      .from("articles")
      .select("*, categories!inner(name, slug), sources(name, homepage_url)")
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .range(options.offset ?? 0, (options.offset ?? 0) + (options.limit ?? 12) - 1);
    if (options.category) query = query.eq("categories.slug", options.category);
    if (options.search?.trim()) {
      query = query.textSearch("search_vector", options.search.trim(), { type: "websearch", config: "english" });
    }
    const { data, error } = await query;
    if (error) {
      if (isUnavailableError(error)) return [];
      throw new Error(`Could not load published articles: ${error.message}`);
    }
    return (data ?? []) as unknown as Article[];
  } catch (error) {
    if (isUnavailableError(error)) return [];
    throw error;
  }
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("articles")
      .select("*, categories(name, slug), sources(name, homepage_url)")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    if (error) {
      if (isUnavailableError(error)) return null;
      throw new Error(`Could not load article: ${error.message}`);
    }
    return data as unknown as Article | null;
  } catch (error) {
    if (isUnavailableError(error)) return null;
    throw error;
  }
}

export async function getTools(options: { search?: string; category?: string } = {}): Promise<ToolListing[]> {
  const supabase = createPublicClient();
  if (!supabase) return filterFallbackTools(options.search, options.category);
  try {
    let query = supabase.from("ai_tools").select("*").eq("is_public", true)
      .order("is_featured", { ascending: false }).order("name");
    if (options.search?.trim()) query = query.textSearch("search_vector", options.search.trim(), { type: "websearch", config: "english" });
    if (options.category?.trim()) query = query.eq("category", options.category.trim());
    const { data, error } = await query.limit(50);
    if (error) {
      if (isUnavailableError(error)) return filterFallbackTools(options.search, options.category);
      throw new Error(`Could not load AI tools: ${error.message}`);
    }
    const tools = (data ?? []) as ToolListing[];
    return tools.length ? tools : filterFallbackTools(options.search, options.category);
  } catch (error) {
    if (isUnavailableError(error)) return filterFallbackTools(options.search, options.category);
    throw error;
  }
}

export async function getToolBySlug(slug: string): Promise<ToolListing | null> {
  const supabase = createPublicClient();
  if (!supabase) return FALLBACK_TOOLS.find((tool) => tool.slug === slug) ?? null;
  try {
    const { data, error } = await supabase.from("ai_tools").select("*")
      .eq("slug", slug).eq("is_public", true).maybeSingle();
    if (error) {
      if (isUnavailableError(error)) return FALLBACK_TOOLS.find((tool) => tool.slug === slug) ?? null;
      throw new Error(`Could not load tool listing: ${error.message}`);
    }
    return (data as ToolListing | null) ?? FALLBACK_TOOLS.find((tool) => tool.slug === slug) ?? null;
  } catch (error) {
    if (isUnavailableError(error)) return FALLBACK_TOOLS.find((tool) => tool.slug === slug) ?? null;
    throw error;
  }
}

export async function getCategories() {
  const supabase = createPublicClient();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase.from("categories")
      .select("id, slug, name, description").order("name");
    if (error) {
      if (isUnavailableError(error)) return [];
      throw new Error(`Could not load categories: ${error.message}`);
    }
    return data ?? [];
  } catch (error) {
    if (isUnavailableError(error)) return [];
    throw error;
  }
}

export async function getDailyEdition(): Promise<{
  id: string;
  edition_date: string;
  title: string;
  summary: string;
  articles: Article[];
} | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const { data: edition, error } = await supabase.from("daily_editions")
      .select("id, edition_date, title, summary, article_ids")
      .eq("edition_date", today).eq("is_published", true).maybeSingle();
    if (error) {
      if (isUnavailableError(error)) return null;
      throw new Error(`Could not load daily edition: ${error.message}`);
    }
    if (!edition || !edition.article_ids.length) return null;
    const { data: articles, error: articleError } = await supabase.from("articles")
      .select("*, categories(name, slug), sources(name, homepage_url)")
      .in("id", edition.article_ids).eq("status", "published");
    if (articleError) {
      if (isUnavailableError(articleError)) return null;
      throw new Error(`Could not load daily edition stories: ${articleError.message}`);
    }
    const ordered = edition.article_ids.flatMap((id: string) => {
      const article = articles?.find((item) => item.id === id);
      return article ? [article as unknown as Article] : [];
    });
    return { ...edition, articles: ordered };
  } catch (error) {
    if (isUnavailableError(error)) return null;
    throw error;
  }
}
