import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedArticles } from "@/lib/data";
import { ArticleCard } from "@/components/article-card";
import { CATEGORIES } from "@/lib/categories";

export const metadata: Metadata = { title: "Latest AI news" };
export const revalidate = 180;

export default async function LatestPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const params = await searchParams;
  const page = Math.max(1, Math.min(1000, Number(params.page) || 1));
  const pageSize = 12;
  const articles = await getPublishedArticles({ limit: pageSize, offset: (page - 1) * pageSize });
  return (
    <div className="page-wrap py-12 md:py-16">
      <p className="eyebrow">Updated as stories are verified</p>
      <h1 className="font-display mt-3 text-5xl font-semibold tracking-[-.075em] md:text-7xl">The latest</h1>
      <p className="mt-4 max-w-xl text-muted">Clear reporting and context on the developments changing artificial intelligence.</p>
      <nav aria-label="Filter by topic" className="mt-7 flex gap-2 overflow-x-auto pb-2">
        <Link href="/latest" className="focus-ring whitespace-nowrap rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white">All updates</Link>
        {CATEGORIES.map((category) => <Link key={category.slug} href={`/${category.slug}`} className="focus-ring whitespace-nowrap rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-muted hover:border-orange hover:text-ink">{category.name}</Link>)}
      </nav>
      {articles.length ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{articles.map((article) => <ArticleCard key={article.id} article={article} />)}</div>
      ) : (
        <div className="mt-10 rounded-2xl border border-dashed border-line bg-white/70 p-10 text-center">
          <p className="font-display text-2xl font-semibold tracking-[-.04em]">Nothing new to report yet.</p>
          <p className="mt-2 text-sm text-muted">We publish only reviewed stories from named sources. Please check back soon.</p>
        </div>
      )}
      <div className="mt-8 flex justify-between">
        {page > 1 ? <Link className="focus-ring rounded-full border border-line px-4 py-2 text-sm" href={`/latest?page=${page - 1}`}>← Newer</Link> : <span />}
        {articles.length === pageSize && <Link className="focus-ring rounded-full border border-line px-4 py-2 text-sm" href={`/latest?page=${page + 1}`}>Older →</Link>}
      </div>
    </div>
  );
}
