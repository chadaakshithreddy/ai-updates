import { z } from "zod";
import { randomUUID } from "node:crypto";

export const ManualArticleSchema = z.object({
  title: z.string().trim().min(8).max(240),
  summary: z.string().trim().min(20).max(700),
  canonical_url: z.string().url(),
  category_id: z.string().uuid(),
  source_id: z.string().uuid(),
  source_published_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).optional()
}).refine((input) => isValidSourcePublicationDate(input.source_published_date || ""), {
  path: ["source_published_date"],
  message: "Source publication date is not a valid calendar date."
});

export function isAdminMember(userId: string | null | undefined, membership: { user_id: string } | null) {
  return Boolean(userId && membership && membership.user_id === userId);
}

export function buildArticleDraft(input: z.infer<typeof ManualArticleSchema>) {
  const { source_published_date, ...article } = input;
  const slugBase = input.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 70);
  return {
    ...article,
    source_published_at: sourcePublicationTimestamp(source_published_date || ""),
    slug: `${slugBase || "story"}-${randomUUID().slice(0, 8)}`,
    status: "draft" as const,
    highlights: [] as string[],
    tags: [] as string[],
    summary_origin: "editor_written" as const,
    read_time_minutes: 3
  };
}

export function articleStatusUpdate(status: "draft" | "published" | "rejected") {
  return {
    status,
    published_at: status === "published" ? new Date().toISOString() : null
  };
}

export function sourcePublicationTimestamp(value: string) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Source publication date must be a calendar date.");
  const date = new Date(`${value}T12:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error("Source publication date is invalid.");
  }
  return date.toISOString();
}

export function isValidSourcePublicationDate(value: string) {
  try {
    sourcePublicationTimestamp(value);
    return true;
  } catch {
    return false;
  }
}
