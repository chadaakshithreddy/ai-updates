import { CATEGORIES } from "@/lib/categories";
import type { Article } from "@/lib/types";

export function normalizeSearchQuery(value: string) {
  return value.trim().replace(/\s+/g, " ").slice(0, 120);
}

export function isKnownCategory(value: string | undefined) {
  return CATEGORIES.some((category) => category.slug === value);
}

export function filterSearchRecords<T extends { title?: string; name?: string; summary?: string | null; description?: string }>(
  records: T[],
  query: string
) {
  const terms = normalizeSearchQuery(query).toLocaleLowerCase("en").split(/\s+/).filter(Boolean);
  if (!terms.length) return records;
  return records.filter((record) => {
    const text = [record.title, record.name, record.summary, record.description].filter(Boolean).join(" ").toLocaleLowerCase("en");
    return terms.every((term) => text.includes(term));
  });
}

export function filterArticlesByCategory<T extends Pick<Article, "categories">>(records: T[], category: string) {
  return records.filter((record) => record.categories?.slug === category);
}
