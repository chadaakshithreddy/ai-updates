"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { collectNews } from "@/lib/ingest";
import { validateExternalUrl, validateHttpLink } from "@/lib/urls";
import { articleStatusUpdate, buildArticleDraft, isValidSourcePublicationDate, ManualArticleSchema, sourcePublicationTimestamp } from "@/lib/admin-logic";

async function assertAdmin() {
  const auth = await requireAdmin();
  if (!auth.authorized) redirect("/admin/login");
  return auth;
}

export async function signOutAdmin() {
  const { createSessionClient } = await import("@/lib/supabase/session");
  const session = await createSessionClient();
  await session?.auth.signOut();
  redirect("/admin/login");
}

export async function runCollection() {
  const auth = await assertAdmin();
  await collectNews(`admin:${auth.user.id}`);
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function setArticleStatus(formData: FormData) {
  const auth = await assertAdmin();
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  if (!z.string().uuid().safeParse(id).success || !["draft", "published", "rejected"].includes(status)) {
    redirect("/admin?error=invalid_article");
  }
  const { error } = await auth.service.from("articles").update(articleStatusUpdate(status as "draft" | "published" | "rejected")).eq("id", id);
  if (error) throw new Error(`Could not update article: ${error.message}`);
  revalidatePath("/admin");
  revalidatePath("/latest");
  revalidatePath("/");
}

export async function deleteArticle(formData: FormData) {
  const auth = await assertAdmin();
  const id = String(formData.get("id") || "");
  if (!z.string().uuid().safeParse(id).success) redirect("/admin?error=invalid_article");
  const { error } = await auth.service.from("articles").delete().eq("id", id);
  if (error) throw new Error(`Could not delete article: ${error.message}`);
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/latest");
  revalidatePath("/[section]", "page");
}

export async function createArticle(formData: FormData) {
  const auth = await assertAdmin();
  const parsed = ManualArticleSchema.safeParse({
    title: formData.get("title"), summary: formData.get("summary"),
    canonical_url: formData.get("sourceUrl"), category_id: formData.get("categoryId"),
    source_id: formData.get("sourceId"), source_published_date: formData.get("sourcePublishedDate") || ""
  });
  if (!parsed.success) redirect("/admin?error=invalid_article");
  const canonicalUrl = validateHttpLink(parsed.data.canonical_url);
  if (!canonicalUrl) redirect("/admin?error=invalid_source_url");
  const { error } = await auth.service.from("articles").insert(buildArticleDraft({
    ...parsed.data, canonical_url: canonicalUrl
  }));
  if (error) throw new Error(`Could not create article: ${error.message}`);
  revalidatePath("/admin");
}

export async function updateArticle(formData: FormData) {
  const auth = await assertAdmin();
  const parsed = z.object({
    id: z.string().uuid(),
    title: z.string().trim().min(8).max(240),
    summary: z.string().trim().min(20).max(700),
    explanation: z.string().trim().max(900),
    whatHappened: z.string().trim().max(700),
    whyItMatters: z.string().trim().max(700),
    sourceUrl: z.string().url(),
    sourcePublishedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).refine(isValidSourcePublicationDate),
    categoryId: z.string().uuid(),
    sourceId: z.string().uuid()
  }).refine((input) => isValidSourcePublicationDate(input.sourcePublishedDate)).safeParse({
    id: formData.get("id"), title: formData.get("title"), summary: formData.get("summary"),
    explanation: formData.get("explanation") || "", whatHappened: formData.get("whatHappened") || "",
    whyItMatters: formData.get("whyItMatters") || "", sourceUrl: formData.get("sourceUrl"),
    sourcePublishedDate: formData.get("sourcePublishedDate") || "",
    categoryId: formData.get("categoryId"), sourceId: formData.get("sourceId")
  });
  if (!parsed.success) redirect("/admin?error=invalid_article");
  const canonicalUrl = validateHttpLink(parsed.data.sourceUrl);
  if (!canonicalUrl) redirect("/admin?error=invalid_source_url");
  const { id, title, summary, explanation, whatHappened, whyItMatters, categoryId, sourceId } = parsed.data;
  const { error } = await auth.service.from("articles").update({
    title, summary, explanation: explanation || null,
    what_happened: whatHappened || null, why_it_matters: whyItMatters || null,
    summary_origin: "editor_written",
    canonical_url: canonicalUrl, category_id: categoryId, source_id: sourceId,
    source_published_at: sourcePublicationTimestamp(parsed.data.sourcePublishedDate)
  }).eq("id", id);
  if (error) throw new Error(`Could not update article: ${error.message}`);
  revalidatePath("/admin");
  revalidatePath("/latest");
  revalidatePath("/[section]", "page");
}

export async function createSource(formData: FormData) {
  const auth = await assertAdmin();
  const parsed = z.object({
    name: z.string().trim().min(2).max(120),
    homepage: z.string().url(),
    feedUrl: z.string().url().optional().or(z.literal("")),
    enabled: z.string().optional()
  }).safeParse({
    name: formData.get("name"), homepage: formData.get("homepage"),
    feedUrl: formData.get("feedUrl") || undefined, enabled: formData.get("enabled") || undefined
  });
  if (!parsed.success) redirect("/admin?error=invalid_source");
  let homepage: string | null;
  try { homepage = validateExternalUrl(parsed.data.homepage).toString(); }
  catch { redirect("/admin?error=unapproved_source_host"); }
  let feedUrl: string | null = null;
  if (parsed.data.feedUrl) {
    try { feedUrl = validateExternalUrl(parsed.data.feedUrl).toString(); }
    catch { redirect("/admin?error=unapproved_feed_host"); }
  }
  if (parsed.data.enabled && !feedUrl) redirect("/admin?error=feed_required");
  const { error } = await auth.service.from("sources").insert({
    name: parsed.data.name, homepage_url: homepage, feed_url: feedUrl,
    is_enabled: Boolean(parsed.data.enabled)
  });
  if (error) throw new Error(`Could not create source: ${error.message}`);
  revalidatePath("/admin");
}

export async function updateSource(formData: FormData) {
  const auth = await assertAdmin();
  const parsed = z.object({
    id: z.string().uuid(),
    name: z.string().trim().min(2).max(120),
    homepage: z.string().url(),
    feedUrl: z.string().url().optional().or(z.literal("")),
    enabled: z.string()
  }).safeParse({
    id: formData.get("id"), name: formData.get("name"),
    homepage: formData.get("homepage"), feedUrl: formData.get("feedUrl") || undefined,
    enabled: formData.get("enabled")
  });
  if (!parsed.success) redirect("/admin?error=invalid_source");
  let homepage: string;
  try { homepage = validateExternalUrl(parsed.data.homepage).toString(); }
  catch { redirect("/admin?error=unapproved_source_host"); }
  let feedUrl: string | null = null;
  if (parsed.data.feedUrl) {
    try { feedUrl = validateExternalUrl(parsed.data.feedUrl).toString(); }
    catch { redirect("/admin?error=unapproved_feed_host"); }
  }
  const enabled = parsed.data.enabled === "true";
  if (enabled && !feedUrl) redirect("/admin?error=feed_required");
  const { error } = await auth.service.from("sources").update({
    name: parsed.data.name, homepage_url: homepage, feed_url: feedUrl, is_enabled: enabled
  }).eq("id", parsed.data.id);
  if (error) throw new Error(`Could not update source: ${error.message}`);
  revalidatePath("/admin");
}

export async function toggleSource(formData: FormData) {
  const auth = await assertAdmin();
  const id = String(formData.get("id") || "");
  const enabled = String(formData.get("enabled") || "") === "true";
  if (!z.string().uuid().safeParse(id).success) redirect("/admin?error=invalid_source");
  const { data: source, error: lookupError } = await auth.service.from("sources").select("feed_url").eq("id", id).single();
  if (lookupError) throw new Error(`Could not load source: ${lookupError.message}`);
  if (enabled && !source.feed_url) redirect("/admin?error=feed_required");
  if (enabled) {
    try { validateExternalUrl(source.feed_url); } catch { redirect("/admin?error=unapproved_feed_host"); }
  }
  const { error } = await auth.service.from("sources").update({ is_enabled: enabled }).eq("id", id);
  if (error) throw new Error(`Could not update source: ${error.message}`);
  revalidatePath("/admin");
}

export async function updateCategory(formData: FormData) {
  const auth = await assertAdmin();
  const parsed = z.object({
    id: z.string().uuid(),
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().max(240)
  }).safeParse({
    id: formData.get("id"), name: formData.get("name"), description: formData.get("description") || ""
  });
  if (!parsed.success) redirect("/admin?error=invalid_category");
  const { error } = await auth.service.from("categories")
    .update({ name: parsed.data.name, description: parsed.data.description })
    .eq("id", parsed.data.id);
  if (error) throw new Error(`Could not update category: ${error.message}`);
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/[section]", "page");
}

export async function saveToolListing(formData: FormData) {
  const auth = await assertAdmin();
  const parsed = z.object({
    id: z.string().uuid().optional().or(z.literal("")),
    name: z.string().trim().min(2).max(100),
    slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    description: z.string().trim().min(20).max(500),
    websiteUrl: z.string().url(),
    category: z.string().trim().max(80),
    isVerified: z.string().optional(),
    isPublic: z.string().optional(),
    isFeatured: z.string().optional()
  }).safeParse({
    id: formData.get("id") || "",
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description"),
    websiteUrl: formData.get("websiteUrl"),
    category: formData.get("category") || "",
    isVerified: formData.get("isVerified") || undefined,
    isPublic: formData.get("isPublic") || undefined,
    isFeatured: formData.get("isFeatured") || undefined
  });
  if (!parsed.success) redirect("/admin?error=invalid_tool");
  const websiteUrl = validateHttpLink(parsed.data.websiteUrl);
  if (!websiteUrl) redirect("/admin?error=invalid_tool_url");
  const payload = {
    name: parsed.data.name, slug: parsed.data.slug, description: parsed.data.description,
    website_url: websiteUrl, category: parsed.data.category || null,
    is_verified: parsed.data.isVerified === "true",
    is_public: parsed.data.isPublic === "true",
    is_featured: parsed.data.isFeatured === "true"
  };
  const result = parsed.data.id
    ? await auth.service.from("ai_tools").update(payload).eq("id", parsed.data.id)
    : await auth.service.from("ai_tools").insert(payload);
  if (result.error) throw new Error(`Could not save tool listing: ${result.error.message}`);
  revalidatePath("/admin");
  revalidatePath("/tools");
  revalidatePath("/search");
}

export async function deleteToolListing(formData: FormData) {
  const auth = await assertAdmin();
  const id = String(formData.get("id") || "");
  if (!z.string().uuid().safeParse(id).success) redirect("/admin?error=invalid_tool");
  const { error } = await auth.service.from("ai_tools").delete().eq("id", id);
  if (error) throw new Error(`Could not delete tool listing: ${error.message}`);
  revalidatePath("/admin");
  revalidatePath("/tools");
  revalidatePath("/search");
}
