import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Clock3 } from "lucide-react";
import { getArticleBySlug, getPublishedArticles } from "@/lib/data";
import { validateHttpLink } from "@/lib/urls";
import { ArticleCard } from "@/components/article-card";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  return article ? {
    title: article.title,
    description: article.summary || undefined,
    openGraph: { type: "article", title: article.title, description: article.summary || undefined, publishedTime: article.published_at || undefined }
  } : {};
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();
  const related = article.categories?.slug ? (await getPublishedArticles({ category: article.categories.slug, limit: 4 })).filter((item) => item.id !== article.id).slice(0, 3) : [];
  const sourceUrl = validateHttpLink(article.canonical_url);
  const sourceDate = article.source_published_at;
  const publishedDate = sourceDate ? new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(new Date(sourceDate)) : "Original date not provided";
  const collectedDate = article.created_at ? new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(new Date(article.created_at)) : null;
  return (
    <article className="page-wrap max-w-4xl py-10 md:py-16">
      <Link href="/latest" className="focus-ring inline-flex items-center gap-2 rounded-sm text-sm font-semibold text-orange-dark"><ArrowLeft size={16} /> Back to latest</Link>
      <header className="mt-8 border-b border-line pb-8">
        {article.categories && <Link className="eyebrow" href={`/${article.categories.slug}`}>{article.categories.name}</Link>}
        <h1 className="font-display mt-4 text-4xl font-semibold leading-[1.06] tracking-[-.07em] md:text-6xl">{article.title}</h1>
        {article.summary && <div className="mt-5 max-w-3xl">
          <p className="eyebrow">{article.summary_origin === "publisher_excerpt" ? "Publisher excerpt" : article.summary_origin === "ai_generated" ? "AI-generated summary" : article.summary_origin === "editor_written" ? "Editor-written summary" : "Summary"}</p>
          <p className="mt-2 text-lg leading-7 text-muted">{article.summary}</p>
        </div>}
        <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
          <span>{article.sources?.name || "Source not listed"}</span><span aria-hidden="true">·</span><span>Originally published <time dateTime={sourceDate || undefined}>{publishedDate}</time></span>
          {article.author_name && <><span aria-hidden="true">·</span><span>By {article.author_name}</span></>}
          {collectedDate && <><span aria-hidden="true">·</span><span>Collected {collectedDate}</span></>}
          <span aria-hidden="true">·</span><span className="flex items-center gap-1"><Clock3 size={13} /> {article.read_time_minutes || 3} min read</span>
        </div>
      </header>
      {article.image_url && <figure className="mt-8 overflow-hidden rounded-2xl bg-sand"><Image unoptimized width={1200} height={700} sizes="(max-width: 896px) 100vw, 896px" className="max-h-[540px] w-full object-cover" src={article.image_url} alt={article.title} />{article.image_attribution && <figcaption className="px-4 py-2 text-xs text-muted">Image supplied by {article.image_attribution}</figcaption>}</figure>}
      <div className="article-prose mx-auto max-w-3xl py-7">
        {article.explanation && <aside className="mb-8 rounded-2xl border border-orange/30 bg-white p-6"><p className="eyebrow">In plain language</p><p className="!mb-0 !mt-2 text-base">{article.explanation}</p></aside>}
        {article.what_happened && <section><h2>What happened</h2><p>{article.what_happened}</p></section>}
        {article.why_it_matters && <section><h2>Why it matters</h2><p>{article.why_it_matters}</p></section>}
        {article.highlights?.length ? <section><h2>Key points</h2><ul className="my-4 space-y-3 pl-5 text-[#4a4540]">{article.highlights.map((highlight, index) => <li key={index} className="list-disc leading-7 marker:text-orange">{highlight}</li>)}</ul></section> : null}
        {article.tags?.length ? <section><h2>Source topics</h2><div className="mt-3 flex flex-wrap gap-2">{article.tags.map((tag) => <span key={tag} className="rounded-full bg-sand px-3 py-1 text-xs text-muted">{tag}</span>)}</div></section> : null}
      </div>
      <footer className="mx-auto max-w-3xl border-y border-line py-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">Source & attribution</p>
        <p className="mt-2 text-sm text-muted">This AI Updates article summarizes and explains reporting from {article.sources?.name || "the original publisher"}. The source’s original publication date is shown above.</p>
        {sourceUrl ? <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="focus-ring mt-4 inline-flex items-center gap-2 rounded-sm text-sm font-semibold text-orange-dark underline underline-offset-4">Read the original source <ArrowUpRight size={15} /></a> : <p className="mt-3 text-sm text-orange-dark">The source link is unavailable.</p>}
      </footer>
      {related.length > 0 && <section className="mt-14"><h2 className="section-title mb-5">Related stories</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{related.map((item) => <ArticleCard key={item.id} article={item} />)}</div></section>}
    </article>
  );
}
