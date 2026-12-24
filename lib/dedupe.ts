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
      return normalizeHeadline(article.title) === normalized;
    }
    return existingUrl === canonical || normalizeHeadline(article.title) === normalized;
  });
}
