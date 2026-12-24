import "server-only";
import { createHash } from "node:crypto";
import { parseFeed } from "@/lib/feeds";
import { canonicalizeUrl, findDuplicate } from "@/lib/dedupe";
import type { Article, FeedItem } from "@/lib/types";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { validateHttpLink } from "@/lib/urls";

type FeedSource = { name: string; homepage: string; feed: string; requireAiTerm?: boolean };
const SOURCES: FeedSource[] = [
  { name: "OpenAI", homepage: "https://openai.com", feed: "https://openai.com/news/rss.xml" },
  { name: "Google AI", homepage: "https://blog.google", feed: "https://blog.google/innovation-and-ai/technology/ai/rss/" },
  { name: "Google DeepMind", homepage: "https://deepmind.google", feed: "https://deepmind.google/blog/rss.xml" },
  { name: "Microsoft", homepage: "https://blogs.microsoft.com", feed: "https://blogs.microsoft.com/feed/", requireAiTerm: true },
  { name: "Berkeley AI Research", homepage: "https://bair.berkeley.edu/blog/", feed: "https://bair.berkeley.edu/blog/feed.xml" },
  { name: "MIT Technology Review", homepage: "https://www.technologyreview.com/topic/artificial-intelligence/", feed: "https://www.technologyreview.com/topic/artificial-intelligence/feed/" },
  { name: "TechCrunch", homepage: "https://techcrunch.com", feed: "https://techcrunch.com/category/artificial-intelligence/feed/" },
  { name: "TechCrunch", homepage: "https://techcrunch.com", feed: "https://techcrunch.com/category/robotics/feed/" },
  { name: "TechCrunch", homepage: "https://techcrunch.com", feed: "https://techcrunch.com/category/venture/feed/", requireAiTerm: true },
  { name: "NVIDIA", homepage: "https://www.nvidia.com/en-us/ai", feed: "https://blogs.nvidia.com/feed/", requireAiTerm: true },
  { name: "Hugging Face", homepage: "https://huggingface.co", feed: "https://huggingface.co/blog/feed.xml" },
  { name: "Meta", homepage: "https://ai.meta.com", feed: "https://about.fb.com/news/feed/", requireAiTerm: true }
];
const MAX_ITEMS_PER_FEED = 30;
export const FALLBACK_ARTICLE_LIMIT = SOURCES.length * MAX_ITEMS_PER_FEED;

let cachedArticles: Article[] | null = null;
let cachedAt = 0;
let refreshInFlight: Promise<Article[]> | null = null;
const AI_RELEVANCE = /\b(ai|artificial intelligence|machine learning|deep learning|llm|language model|foundation model|generative|robot|robotics|agentic|ai agent|neural network|computer vision|speech synthesis|text to speech|model training|inference|chatgpt|gemini|claude|llama|copilot|openai|anthropic|deepmind|nvidia|hugging face)\b/i;
const TAG_CATEGORIES: Array<[CategorySlug, RegExp]> = [
  ["robotics", /\b(robotics|robot|physical ai)\b/i],
  ["agents", /\b(agent|agents|agentic)\b/i],
  ["image-video", /\b(image|video|audio|music generation|diffusion|media generation)\b/i],
  ["research", /\b(research|paper|science|benchmark|evaluation|study|arxiv)\b/i],
  ["startups", /\b(startup|venture|funding|investment|acquisition)\b/i],
  ["tools", /\b(tool|product|app|assistant|coding|developer)\b/i],
  ["models", /\b(model|release|launch|checkpoint|weights)\b/i]
];

function stripMarkup(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&apos;/g, "'")
    .replace(/&#0*39;/g, "'")
    .replace(/&#8217;/g, "'")
    .replace(/&#0*38;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&[a-zA-Z0-9#]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function categoryForFallbackArticle(title: string, text: string, tags: string[] = []) {
  const haystack = `${title} ${text} ${tags.join(" ")}`.toLocaleLowerCase("en");
  for (const [slug, pattern] of TAG_CATEGORIES) {
    if (pattern.test(tags.join(" "))) return slug;
  }
  const rules: Array<[CategorySlug, string[]]> = [
    ["robotics", ["robot", "robotics", "autonomous machine", "physical ai"]],
    ["image-video", ["image", "video", "audio generation", "music generation", "diffusers", "generative media", "multimodal", "diffusion"]],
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
  const summary = publisherText
    .slice(0, 700);
  const title = item.title.trim();
  const slugBase = title.toLocaleLowerCase("en").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 70) || "story";
  const digest = createHash("sha256").update(canonicalizeUrl(item.link)).digest("hex").slice(0, 8);
  const categorySlug = categoryForFallbackArticle(title, publisherText, item.categories);
  const category = getCategory(categorySlug);
  const publishedAt = item.isoDate && !Number.isNaN(Date.parse(item.isoDate))
    ? new Date(item.isoDate).toISOString()
    : null;
  const collectedAt = new Date().toISOString();
  const wordCount = `${title} ${summary}`.trim().split(/\s+/).filter(Boolean).length;
  const imageUrl = item.imageUrl || item.enclosure?.url;
  return {
    id: `fallback-${digest}`,
    slug: `${slugBase}-${digest}`,
    title,
    summary: summary || null,
    explanation: null,
    what_happened: null,
    why_it_matters: null,
    highlights: [],
    tags: item.categories?.slice(0, 12) || [],
    author_name: item.author || null,
    image_attribution: imageUrl ? source.name : null,
    summary_origin: "publisher_excerpt",
    image_url: imageUrl ? validateHttpLink(imageUrl) : null,
    canonical_url: canonicalizeUrl(item.link),
    source_published_at: publishedAt,
    published_at: collectedAt,
    created_at: collectedAt,
    read_time_minutes: Math.max(1, Math.ceil(wordCount / 220)),
    status: "published",
    category_id: null,
    categories: category ? { name: category.name, slug: category.slug } : null,
    sources: { name: source.name, homepage_url: source.homepage }
  };
}

export function groupFallbackArticlesByCoverage(articles: Article[]): Article[] {
  const grouped: Article[] = [];
  for (const article of articles) {
    const duplicateIndex = grouped.findIndex((existing) => findDuplicate({
      title: article.title,
      link: article.canonical_url
    }, [{
      title: existing.title,
      canonical_url: existing.canonical_url
    }]));
    const sourceName = article.sources?.name;
    if (duplicateIndex === -1) {
      grouped.push({
        ...article,
        coverage_count: sourceName ? 1 : 0,
        coverage_sources: sourceName ? [sourceName] : []
      });
      continue;
    }
    if (sourceName) {
      const existing = grouped[duplicateIndex];
      const sources = [...new Set([...(existing.coverage_sources ?? []), sourceName])];
      grouped[duplicateIndex] = { ...existing, coverage_count: sources.length, coverage_sources: sources };
    }
  }
  return grouped;
}

export async function getFallbackArticles(limit = 24): Promise<Article[]> {
  const now = Date.now();
  if (cachedArticles && now - cachedAt < 5 * 60 * 1000) {
    return cachedArticles.slice(0, limit);
  }
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const batches = await Promise.allSettled(SOURCES.map(async (source) => {
        const items = await parseFeed(source.feed, 5000, 1);
        return items
          .filter((item) => !source.requireAiTerm || AI_RELEVANCE.test(
            `${item.title} ${stripMarkup(item.contentSnippet || item.content || "")} ${(item.categories || []).join(" ")}`
          ))
          .slice(0, MAX_ITEMS_PER_FEED)
          .map((item) => buildFallbackArticle(item, source));
      }));
      const articles = batches.flatMap((batch, index) => {
        if (batch.status === "fulfilled") return batch.value;
        const message = batch.reason instanceof Error ? batch.reason.message : "Unknown feed error";
        console.warn(`Publisher feed unavailable (${SOURCES[index].name}): ${message}`);
        return [];
      });
      const sortedArticles = articles.sort((left, right) => {
        const leftDate = Date.parse(left.source_published_at || left.created_at);
        const rightDate = Date.parse(right.source_published_at || right.created_at);
        return rightDate - leftDate;
      });
      const unique = groupFallbackArticlesByCoverage(sortedArticles);
      if (unique.length) {
        cachedArticles = unique;
        cachedAt = Date.now();
      }
      return cachedArticles ?? [];
    })();
  }
  try {
    const articles = await refreshInFlight;
    return articles.slice(0, limit);
  } finally {
    refreshInFlight = null;
  }
}

