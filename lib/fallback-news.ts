import "server-only";
import { createHash } from "node:crypto";
import { parseFeed } from "@/lib/feeds";
import { canonicalizeUrl } from "@/lib/dedupe";
import type { Article, FeedItem } from "@/lib/types";
import { CATEGORIES, getCategory } from "@/lib/categories";

const SOURCES = [
  { name: "OpenAI", homepage: "https://openai.com", feed: "https://openai.com/news/rss.xml" },
  { name: "Google AI", homepage: "https://ai.google", feed: "https://blog.google/innovation-and-ai/technology/ai/rss/" },
  { name: "TechCrunch", homepage: "https://techcrunch.com", feed: "https://techcrunch.com/category/artificial-intelligence/feed/" },
  { name: "Hugging Face", homepage: "https://huggingface.co", feed: "https://huggingface.co/blog/feed.xml" }
] as const;

let cachedArticles: Article[] | null = null;
let cachedAt = 0;

function stripMarkup(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#8217;/g, "'")
    .replace(/&[a-zA-Z0-9#]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function categoryForFallbackArticle(title: string, text: string) {
  const haystack = `${title} ${text}`.toLocaleLowerCase("en");
  const rules: Array<[CategorySlug, string[]]> = [
    ["robotics", ["robot", "robotics", "autonomous machine"]],
    ["image-video", ["image", "video", "diffusers", "generative media", "multimodal", "diffusion"]],
    ["agents", ["agent", "agentic"]],
    ["research", ["research", "paper", "benchmark", "science", "physics", "evaluation", "model"]],
    ["tools", ["chatgpt", "copilot", "assistant", "tool", "app", "platform"]],
    ["startups", ["startup", "funding", "acquired", "acquisition", "seed"]],
    ["industry", ["company", "enterprise", "industry", "policy", "regulation", "government", "security"]]
  ];
  for (const [slug, terms] of rules) {
    if (terms.some((term) => haystack.includes(term))) return slug;
  }
  return "industry";
}

type CategorySlug = (typeof CATEGORIES)[number]["slug"];

export function buildFallbackArticle(
  item: FeedItem,
  source: { name: string; homepage: string }
): Article {
  const publisherText = stripMarkup(item.contentSnippet || item.content || "");
  const summary = (publisherText || `Reporting and announcements published by ${source.name}.`)
    .slice(0, 700);
  const title = item.title.trim();
  const slugBase = title.toLocaleLowerCase("en").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 70) || "story";
  const digest = createHash("sha256").update(canonicalizeUrl(item.link)).digest("hex").slice(0, 8);
  const categorySlug = categoryForFallbackArticle(title, publisherText);
  const category = getCategory(categorySlug);
  const publishedAt = item.isoDate && !Number.isNaN(Date.parse(item.isoDate))
    ? new Date(item.isoDate).toISOString()
    : null;
  return {
    id: `fallback-${digest}`,
    slug: `${slugBase}-${digest}`,
    title,
    summary,
    explanation: null,
    what_happened: null,
    why_it_matters: null,
    highlights: [],
    image_url: null,
    canonical_url: canonicalizeUrl(item.link),
    source_published_at: publishedAt,
    published_at: publishedAt,
    created_at: publishedAt || new Date().toISOString(),
    read_time_minutes: 3,
    status: "published",
    category_id: null,
    categories: category ? { name: category.name, slug: category.slug } : null,
    sources: { name: source.name, homepage_url: source.homepage }
  };
}

export async function getFallbackArticles(limit = 24): Promise<Article[]> {
  const now = Date.now();
  if (cachedArticles && now - cachedAt < 5 * 60 * 1000) {
    return cachedArticles.slice(0, limit);
  }
  const batches = await Promise.allSettled(SOURCES.map(async (source) => {
    try {
      const items = await parseFeed(source.feed);
      return items.slice(0, 12).map((item) => buildFallbackArticle(item, source));
    } catch {
      return [] as Article[];
    }
  }));
  const articles = batches.flatMap((batch) => batch.status === "fulfilled" ? batch.value : []);
  const unique = new Map<string, Article>();
  for (const article of articles) {
    if (!unique.has(article.canonical_url)) unique.set(article.canonical_url, article);
  }
  cachedArticles = [...unique.values()].sort((left, right) => {
    const leftDate = Date.parse(left.source_published_at || left.created_at);
    const rightDate = Date.parse(right.source_published_at || right.created_at);
    return rightDate - leftDate;
  });
  cachedAt = now;
  return cachedArticles.slice(0, limit);
}

