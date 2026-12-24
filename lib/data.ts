import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import type { Article, ToolListing } from "@/lib/types";
import { FALLBACK_TOOLS, filterFallbackTools } from "@/lib/fallback-tools";
import { FALLBACK_ARTICLE_LIMIT, getFallbackArticles } from "@/lib/fallback-news";
import { findDuplicate } from "@/lib/dedupe";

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
  const offset = options.offset ?? 0;
  const limit = options.limit ?? 12;
  if (!supabase) {
    const fallback = await getFallbackArticles(FALLBACK_ARTICLE_LIMIT);
    return filterFallbackArticles(fallback, options);
  }
  try {
    const rangeStart = offset >= 1000 ? offset : 0;
    const rangeEnd = offset >= 1000 ? offset + limit - 1 : Math.min(offset + limit - 1, 999);
    let query = supabase
      .from("articles")
      .select("*, categories!inner(name, slug), sources(name, homepage_url)")
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .range(rangeStart, rangeEnd);
    if (options.category) query = query.eq("categories.slug", options.category);
    if (options.search?.trim()) {
      query = query.textSearch("search_vector", options.search.trim(), { type: "websearch", config: "english" });
    }
    const { data, error } = await query;
    if (error) {
      if (isUnavailableError(error)) {
        const fallback = await getFallbackArticles(FALLBACK_ARTICLE_LIMIT);
        return filterFallbackArticles(fallback, options);
      }
      throw new Error(`Could not load published articles: ${error.message}`);
    }
    const databaseArticles = (data ?? []) as unknown as Article[];
    if (offset >= 1000) return databaseArticles;
    const fallback = await getFallbackArticles(FALLBACK_ARTICLE_LIMIT);
    const merged = [...databaseArticles];
    for (const article of filterFallbackArticles(fallback, { ...options, offset: 0, limit: 200 })) {
      if (!findDuplicate({ title: article.title, link: article.canonical_url }, merged.map((item) => ({
        title: item.title,
        canonical_url: item.canonical_url
      })))) {
        merged.push(article);
      }
    }
    return merged
      .sort((left, right) => Date.parse(right.source_published_at || right.published_at || right.created_at) - Date.parse(left.source_published_at || left.published_at || left.created_at))
      .slice(offset, offset + limit);
  } catch (error) {
    if (isUnavailableError(error)) {
      const fallback = await getFallbackArticles(FALLBACK_ARTICLE_LIMIT);
      return filterFallbackArticles(fallback, options);
    }
    throw error;
  }
}

export async function getTrendingArticles(limit = 3): Promise<Article[]> {
  const fallback = await getFallbackArticles(FALLBACK_ARTICLE_LIMIT);
  return fallback
    .filter((article) => (article.coverage_count ?? 0) > 1)
    .sort((left, right) =>
      (right.coverage_count ?? 0) - (left.coverage_count ?? 0) ||
      Date.parse(right.source_published_at || right.published_at || right.created_at) -
        Date.parse(left.source_published_at || left.published_at || left.created_at)
    )
    .slice(0, limit);
}

function filterFallbackArticles(
  articles: Article[],
  options: { category?: string; search?: string; limit?: number; offset?: number }
) {
  const searchTerms = options.search?.trim().toLocaleLowerCase("en").split(/\s+/).filter(Boolean) ?? [];
  const filtered = articles.filter((article) => {
    if (options.category && article.categories?.slug !== options.category) return false;
    if (!searchTerms.length) return true;
    const text = [article.title, article.summary, article.categories?.name, article.sources?.name, ...(article.tags || [])]
      .filter(Boolean).join(" ").toLocaleLowerCase("en");
    return searchTerms.every((term) => text.includes(term));
  });
  const offset = options.offset ?? 0;
  const limit = options.limit ?? 12;
  return filtered.slice(offset, offset + limit);
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  const supabase = createPublicClient();
  if (!supabase) {
    return (await getFallbackArticles(FALLBACK_ARTICLE_LIMIT)).find((article) => article.slug === slug) ?? null;
  }
  try {
    const { data, error } = await supabase
      .from("articles")
      .select("*, categories(name, slug), sources(name, homepage_url)")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    if (error) {
      if (isUnavailableError(error)) {
        return (await getFallbackArticles(FALLBACK_ARTICLE_LIMIT)).find((article) => article.slug === slug) ?? null;
      }
      throw new Error(`Could not load article: ${error.message}`);
    }
    if (data) return data as unknown as Article;
    return (await getFallbackArticles(FALLBACK_ARTICLE_LIMIT)).find((article) => article.slug === slug) ?? null;
  } catch (error) {
    if (isUnavailableError(error)) {
      return (await getFallbackArticles(FALLBACK_ARTICLE_LIMIT)).find((article) => article.slug === slug) ?? null;
    }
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
    const merged = new Map(filterFallbackTools(options.search, options.category).map((tool) => [tool.slug, tool]));
    for (const tool of tools) merged.set(tool.slug, tool);
    return [...merged.values()].sort((left, right) =>
      Number(right.is_featured) - Number(left.is_featured) || left.name.localeCompare(right.name)
    );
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
  if (!supabase) {
    const articles = await getFallbackArticles(5);
    if (!articles.length) return null;
    return {
      id: "fallback-daily-edition",
      edition_date: new Date().toISOString().slice(0, 10),
      title: "The AI Updates daily edition",
      summary: articles.map((article) => article.title).join(" · ").slice(0, 700),
      articles
    };
  }
  try {
    const today = new Date().toISOString().slice(0, 10);
    const { data: edition, error } = await supabase.from("daily_editions")
      .select("id, edition_date, title, summary, article_ids")
      .eq("edition_date", today).eq("is_published", true).maybeSingle();
    if (error) {
      if (isUnavailableError(error)) {
        const articles = await getFallbackArticles(5);
        if (!articles.length) return null;
        return {
          id: "fallback-daily-edition",
          edition_date: new Date().toISOString().slice(0, 10),
          title: "The AI Updates daily edition",
          summary: articles.map((article) => article.title).join(" · ").slice(0, 700),
          articles
        };
      }
      throw new Error(`Could not load daily edition: ${error.message}`);
    }
    if (!edition || !edition.article_ids.length) {
      const articles = await getFallbackArticles(5);
      if (!articles.length) return null;
      return {
        id: "fallback-daily-edition",
        edition_date: new Date().toISOString().slice(0, 10),
        title: "The AI Updates daily edition",
        summary: articles.map((article) => article.title).join(" · ").slice(0, 700),
        articles
      };
    }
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
    if (isUnavailableError(error)) {
      const articles = await getFallbackArticles(5);
      if (!articles.length) return null;
      return {
        id: "fallback-daily-edition",
        edition_date: new Date().toISOString().slice(0, 10),
        title: "The AI Updates daily edition",
        summary: articles.map((article) => article.title).join(" · ").slice(0, 700),
        articles
      };
    }
    throw error;
  }
}
