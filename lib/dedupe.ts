import type { FeedItem } from "@/lib/types";

export function normalizeHeadline(value: string) {
  return value.toLocaleLowerCase("en").normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ").trim();
}

export function canonicalizeUrl(value: string) {
  const url = new URL(value);
  url.hash = "";
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref"].forEach((key) => url.searchParams.delete(key));
  return url.toString().replace(/\/$/, "");
}

export function areHeadlinesSimilar(left: string, right: string) {
  const leftTokens = new Set(normalizeHeadline(left).split(" ").filter((token) => token.length > 2));
  const rightTokens = new Set(normalizeHeadline(right).split(" ").filter((token) => token.length > 2));
  if (leftTokens.size < 4 || rightTokens.size < 4) return false;
  const intersection = [...leftTokens].filter((token) => rightTokens.has(token)).length;
  const union = new Set([...leftTokens, ...rightTokens]).size;
  return union > 0 && intersection / union >= 0.82;
}

export function findDuplicate(
  item: Pick<FeedItem, "title" | "link">,
  existing: Array<{ title: string; canonical_url: string }>
) {
  let canonical: string;
  try {
    canonical = canonicalizeUrl(item.link);
  } catch {
    return true;
  }
  const normalized = normalizeHeadline(item.title);
  return existing.some((article) => {
    let existingUrl = "";
    try {
      existingUrl = canonicalizeUrl(article.canonical_url);
    } catch {
      return normalizeHeadline(article.title) === normalized ||
        areHeadlinesSimilar(article.title, item.title);
    }
    return existingUrl === canonical ||
      normalizeHeadline(article.title) === normalized ||
      areHeadlinesSimilar(article.title, item.title);
  });
}
