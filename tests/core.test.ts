import { afterEach, describe, expect, it, vi } from "vitest";
import { parseFeed } from "@/lib/feeds";
import { validateExternalUrl, validateHttpLink } from "@/lib/urls";
import { canonicalizeUrl, findDuplicate, normalizeHeadline } from "@/lib/dedupe";
import { validateGeminiResponse } from "@/lib/gemini";
import { articleStatusUpdate, buildArticleDraft, isAdminMember, ManualArticleSchema, sourcePublicationTimestamp } from "@/lib/admin-logic";
import { filterArticlesByCategory, filterSearchRecords, isKnownCategory, normalizeSearchQuery } from "@/lib/search";
import { initialArticleStatus, isCronAuthorized } from "@/lib/publish-policy";
import { filterFallbackTools, FALLBACK_TOOLS } from "@/lib/fallback-tools";
import { buildFallbackArticle, categoryForFallbackArticle } from "@/lib/fallback-news";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("feed parsing and source URL policy", () => {
  it("parses publisher-provided RSS without losing title or original date", async () => {
    const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title>OpenAI</title><link>https://openai.com</link><description>News</description><item><title>A new AI research release</title><link>https://openai.com/index/research-release/</link><pubDate>Tue, 24 Dec 2026 10:00:00 GMT</pubDate><description><![CDATA[An original publisher excerpt with useful details about the announcement.]]></description></item></channel></rss>`;
    globalThis.fetch = vi.fn().mockResolvedValue(new Response(xml, { status: 200, headers: { "content-type": "application/rss+xml" } }));
    const entries = await parseFeed("https://openai.com/news.xml");
    expect(entries).toHaveLength(1);
    expect(entries[0].title).toBe("A new AI research release");
    expect(entries[0].isoDate).toBeTruthy();
    expect(entries[0].link).toBe("https://openai.com/index/research-release/");
  });

  it("retries rate-limited feeds once and enforces the declared size before reading", async () => {
    const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title>OpenAI</title><link>https://openai.com</link><description>News</description></channel></rss>`;
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 429, headers: { "retry-after": "0" } }))
      .mockResolvedValueOnce(new Response(xml, { status: 200, headers: { "content-type": "application/rss+xml" } }));
    globalThis.fetch = fetchMock;
    await expect(parseFeed("https://openai.com/news.xml")).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    globalThis.fetch = vi.fn().mockResolvedValue(new Response("x", {
      status: 200, headers: { "content-type": "application/rss+xml", "content-length": "2000001" }
    }));
    await expect(parseFeed("https://openai.com/news.xml")).rejects.toThrow("2 MB limit");
  });

  it("rejects hosts outside the allowlist and private URL forms", () => {
    expect(() => validateExternalUrl("https://example.net/feed.xml")).toThrow();
    expect(() => validateExternalUrl("http://openai.com/feed.xml")).toThrow();
    expect(() => validateExternalUrl("https://127.0.0.1/feed.xml")).toThrow();
    expect(() => validateExternalUrl("https://openai.com@127.0.0.1/feed.xml")).toThrow();
    expect(validateExternalUrl("https://blog.openai.com/rss.xml").hostname).toBe("blog.openai.com");
    expect(validateHttpLink("https://127.0.0.1/private")).toBeNull();
    expect(validateHttpLink("https://localhost/image.png")).toBeNull();
    expect(validateHttpLink("https://openai.com@attacker.example/story")).toBeNull();
  });
});

describe("duplicate detection", () => {
  it("canonicalizes tracking parameters and compares normalized headlines", () => {
    expect(canonicalizeUrl("https://openai.com/story/?utm_source=feed#top")).toBe("https://openai.com/story");
    expect(normalizeHeadline("  New—Model!  ")).toBe("new model");
    expect(findDuplicate({ title: "Different headline", link: "https://openai.com/story?ref=home" }, [
      { title: "Original", canonical_url: "https://openai.com/story" }
    ])).toBe(true);
    expect(findDuplicate({ title: "NEW model", link: "https://openai.com/another" }, [
      { title: "New model!", canonical_url: "https://openai.com/story" }
    ])).toBe(true);
  });
});

describe("Gemini output validation and publication policy", () => {
  const valid = {
    relevant: true, relevanceReason: "AI model launch",
    summary: "A concise original summary with enough meaningful detail for readers.",
    explanation: "A plain-language explanation that helps a general reader understand the story.",
    whatHappened: "The organization announced a new model and described its capabilities.",
    whyItMatters: "The release could change how developers build software for these tasks.",
    highlights: ["The model is available to developers today.", "The company published evaluation results."],
    category: "models"
  };

  it("accepts valid structured output and rejects missing or unsupported fields", () => {
    expect(validateGeminiResponse(valid).category).toBe("models");
    expect(() => validateGeminiResponse({ ...valid, category: "made-up" })).toThrow();
    expect(() => validateGeminiResponse({ ...valid, highlights: [] })).toThrow();
  });

  it("routes relevant stories to review by default and rejects irrelevant stories", () => {
    expect(initialArticleStatus(true)).toBe("pending_review");
    expect(initialArticleStatus(false)).toBe("rejected");
    expect(initialArticleStatus(true, false)).toBe("published");
  });
});

describe("editorial article creation and admin gate", () => {
  const draftInput = {
    title: "A careful headline for a new model",
    summary: "A clear, original explanation of the development with useful context.",
    canonical_url: "https://openai.com/index/new-model/",
    category_id: "0258f4de-424e-4e16-b405-6dcfb26a1806",
    source_id: "deff6e5f-bb1e-4ec1-9af7-45f0499aa7ad"
  };

  it("validates and stores a new article as a draft before any publish action", () => {
    expect(ManualArticleSchema.safeParse(draftInput).success).toBe(true);
    expect(ManualArticleSchema.safeParse({ ...draftInput, source_published_date: "2026-02-31" }).success).toBe(false);
    const draft = buildArticleDraft(draftInput);
    expect(draft.status).toBe("draft");
    expect(draft.slug).toMatch(/^a-careful-headline-for-a-new-model-/);
  });

  it("sets a publication timestamp only when an editor publishes", () => {
    expect(articleStatusUpdate("draft").published_at).toBeNull();
    expect(articleStatusUpdate("published").published_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(sourcePublicationTimestamp("2026-12-24")).toBe("2026-12-24T12:00:00.000Z");
    expect(() => sourcePublicationTimestamp("2026-02-31")).toThrow();
  });

  it("requires the signed-in identity to match a server-side admin membership", () => {
    expect(isAdminMember("user-1", { user_id: "user-1" })).toBe(true);
    expect(isAdminMember("user-1", { user_id: "user-2" })).toBe(false);
    expect(isAdminMember(undefined, { user_id: "user-1" })).toBe(false);
  });
});

describe("search and category filters", () => {
  it("normalizes terms, bounds long queries, and recognizes known topics", () => {
    expect(normalizeSearchQuery("  AI   research ")).toBe("AI research");
    expect(normalizeSearchQuery("x".repeat(140))).toHaveLength(120);
    expect(isKnownCategory("robotics")).toBe(true);
    expect(isKnownCategory("private")).toBe(false);
  });

  it("filters search records by every query word and stories by category", () => {
    const records = [
      { name: "Open model", description: "An AI model for research" },
      { name: "Image editor", description: "Creative tools for artists" }
    ];
    expect(filterSearchRecords(records, "AI research")).toEqual([records[0]]);
    expect(filterArticlesByCategory([
      { categories: { slug: "models", name: "AI Models" } },
      { categories: { slug: "research", name: "Research" } }
    ], "research")).toHaveLength(1);
  });

  it("provides only verified official-directory fallbacks when database data is unavailable", () => {
    expect(FALLBACK_TOOLS.length).toBeGreaterThanOrEqual(8);
    expect(FALLBACK_TOOLS.every((tool) => tool.is_verified && tool.website_url.startsWith("https://"))).toBe(true);
    expect(filterFallbackTools("coding", "").map((tool) => tool.slug)).toContain("github-copilot");
    expect(filterFallbackTools("", "Assistants")).toHaveLength(3);
  });

  it("builds source-attributed fallback news without inventing article fields", () => {
    const article = buildFallbackArticle({
      title: "A new robotics research model",
      link: "https://openai.com/index/robotics-model",
      isoDate: "2026-12-24T10:00:00.000Z",
      contentSnippet: "<p>Researchers published a new model for robotic planning.</p>"
    }, { name: "OpenAI", homepage: "https://openai.com" });
    expect(article.canonical_url).toBe("https://openai.com/index/robotics-model");
    expect(article.source_published_at).toBe("2026-12-24T10:00:00.000Z");
    expect(article.sources?.name).toBe("OpenAI");
    expect(article.summary).toContain("robotic planning");
    expect(article.explanation).toBeNull();
    expect(categoryForFallbackArticle("Robotics and agents", "")).toBe("robotics");
  });
});

describe("scheduler authorization", () => {
  it("accepts only a well-formed bearer token matching the configured secret", () => {
    expect(isCronAuthorized("Bearer long-random-secret", "long-random-secret")).toBe(true);
    expect(isCronAuthorized("Bearer nope", "long-random-secret")).toBe(false);
    expect(isCronAuthorized("long-random-secret", "long-random-secret")).toBe(false);
    expect(isCronAuthorized("Bearer long-random-secret extra", "long-random-secret")).toBe(false);
    expect(isCronAuthorized("Bearer any", undefined)).toBe(false);
  });
});
