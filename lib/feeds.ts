import "server-only";
import Parser from "rss-parser";
import type { FeedItem } from "@/lib/types";
import { validateExternalUrl } from "@/lib/urls";

const parser = new Parser({
  customFields: { item: ["media:content", "media:thumbnail"] }
});

function textValue(value: unknown, maxLength: number): string | undefined {
  if (typeof value === "string") return value.trim().slice(0, maxLength) || undefined;
  if (Array.isArray(value)) return textValue(value[0], maxLength);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return textValue(record.name ?? record._ ?? record.value ?? record.text, maxLength);
  }
  return undefined;
}

function mediaUrl(value: unknown): string | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  if (!first || typeof first !== "object") return undefined;
  const record = first as Record<string, unknown>;
  if (typeof record.url === "string") return record.url;
  const attributes = record.$;
  if (attributes && typeof attributes === "object" && "url" in attributes) {
    const url = (attributes as { url?: unknown }).url;
    return typeof url === "string" ? url : undefined;
  }
  return undefined;
}

export async function parseFeed(feedUrl: string, timeoutMs = 10000, maxAttempts = 2): Promise<FeedItem[]> {
  const url = validateExternalUrl(feedUrl);
  let response: Response | undefined;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      response = await fetch(url, {
        redirect: "error",
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          "User-Agent": "AIUpdatesNewsBot/1.0",
          Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml"
        }
      });
      if (response.status !== 429 && response.status < 500) break;
      if (attempt === maxAttempts - 1) break;
      const retryAfter = Number(response.headers.get("retry-after"));
      await new Promise((resolve) => setTimeout(resolve, Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 3000) : 500));
    } catch (error) {
      if (attempt === maxAttempts - 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
  }
  if (!response) throw new Error("Feed request did not produce a response.");
  if (!response.ok) throw new Error(`Feed request failed (${response.status}).`);
  const contentType = response.headers.get("content-type") ?? "";
  if (!/(xml|rss|atom)/i.test(contentType)) throw new Error("Source did not return an XML feed.");
  const maxBytes = 2_000_000;
  const contentLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) throw new Error("Feed response exceeded the 2 MB limit.");
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Feed response had no readable body.");
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      throw new Error("Feed response exceeded the 2 MB limit.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const xml = new TextDecoder().decode(bytes);
  const feed = await parser.parseString(xml);
  return feed.items.slice(0, 100).flatMap((item) => {
    const title = textValue(item.title, 500);
    const link = textValue(item.link, 2000);
    if (!title || !link) return [];
    const extended = item as typeof item & Record<string, unknown>;
    const enclosure = item.enclosure;
    const enclosureUrl = enclosure?.type?.startsWith("image/")
      ? enclosure.url
      : undefined;
    const imageUrl = enclosureUrl ||
      mediaUrl(extended["media:thumbnail"]) ||
      mediaUrl(extended["media:content"]);
    const categories = Array.isArray(item.categories)
      ? item.categories.flatMap((category) => textValue(category, 120) ?? []).slice(0, 12)
      : [];
    return [{
      title,
      link,
      isoDate: textValue(item.isoDate || item.pubDate, 100),
      author: textValue(item.creator, 160),
      categories,
      imageUrl,
      contentSnippet: textValue(item.contentSnippet, 9000),
      content: textValue(item.content, 9000),
      enclosure: imageUrl ? { url: imageUrl } : undefined
    }];
  });
}
