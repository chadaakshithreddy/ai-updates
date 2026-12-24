import type { MetadataRoute } from "next";
import { CATEGORIES } from "@/lib/categories";
import { getPublishedArticles } from "@/lib/data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://aiupdates.example";
  const articles = await getPublishedArticles({ limit: 1000 });
  const fixed: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "hourly", priority: 1 },
    { url: `${base}/latest`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/search`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.4 },
    ...CATEGORIES.map((category) => ({ url: `${base}/${category.slug}`, changeFrequency: "daily" as const, priority: 0.7 }))
  ];
  return [...fixed, ...articles.map((article) => ({ url: `${base}/article/${article.slug}`, lastModified: article.published_at || article.created_at, changeFrequency: "monthly" as const, priority: 0.8 }))];
}
