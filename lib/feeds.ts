import "server-only";
import Parser from "rss-parser";
import type { FeedItem } from "@/lib/types";
import { validateExternalUrl } from "@/lib/urls";

const parser = new Parser();

export async function parseFeed(feedUrl: string): Promise<FeedItem[]> {
  const url = validateExternalUrl(feedUrl);
  let response: Response | undefined;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      response = await fetch(url, {
        redirect: "error",
        signal: AbortSignal.timeout(10000),
        headers: {
          "User-Agent": "AIUpdatesNewsBot/1.0",
          Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml"
        }
      });
      if (response.status !== 429 && response.status < 500) break;
      if (attempt === 1) break;
      const retryAfter = Number(response.headers.get("retry-after"));
      await new Promise((resolve) => setTimeout(resolve, Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 3000) : 500));
    } catch (error) {
      if (attempt === 1) throw error;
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
    if (!item.title || !item.link) return [];
    return [{
      title: item.title.trim().slice(0, 500),
      link: item.link,
      isoDate: item.isoDate || item.pubDate,
      contentSnippet: item.contentSnippet?.slice(0, 9000),
      content: item.content?.slice(0, 9000),
      enclosure: item.enclosure ? { url: item.enclosure.url } : undefined
    }];
  });
}
