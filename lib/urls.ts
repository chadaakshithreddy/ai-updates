const APPROVED_FEED_HOSTS = new Set([
  "openai.com", "anthropic.com", "google.com", "blog.google", "deepmind.google", "microsoft.com",
  "meta.com", "about.fb.com", "nvidia.com", "huggingface.co", "arxiv.org", "techcrunch.com",
  "bair.berkeley.edu", "technologyreview.com"
]);

export function validateExternalUrl(raw: string, allowedHosts: ReadonlySet<string> = APPROVED_FEED_HOSTS): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("URL is invalid.");
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  const allowed = [...allowedHosts].some((candidate) => host === candidate || host.endsWith(`.${candidate}`));
  if (url.protocol !== "https:" || url.username || url.password || !allowed) {
    throw new Error("Only HTTPS URLs from approved source hosts are allowed.");
  }
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ||
      /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) {
    throw new Error("Private and literal IP hosts are not allowed.");
  }
  return url;
}

export function validateHttpLink(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ||
        host.endsWith(".internal") || /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) return null;
    return url.toString();
  } catch {
    return null;
  }
}
