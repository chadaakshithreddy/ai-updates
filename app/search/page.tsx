import type { Metadata } from "next";
import { getPublishedArticles, getTools } from "@/lib/data";
import { ArticleCard } from "@/components/article-card";
import { SearchForm } from "@/components/search-form";
import { ToolCard } from "@/components/tool-card";
import { CATEGORIES } from "@/lib/categories";
import { isKnownCategory, normalizeSearchQuery } from "@/lib/search";

export const metadata: Metadata = { title: "Search" };
export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; page?: string }> }) {
  const params = await searchParams;
  const query = normalizeSearchQuery(params.q || "");
  const category = isKnownCategory(params.category) ? params.category : undefined;
  const pageSize = 12;
  const page = Math.max(1, Math.min(1000, Number(params.page) || 1));
  const [articles, tools] = query ? await Promise.all([
    getPublishedArticles({ search: query, category, limit: pageSize + 1, offset: (page - 1) * pageSize }),
    getTools({ search: query })
  ]) : [[], []];
  const hasOlder = articles.length > pageSize;
  const pageArticles = articles.slice(0, pageSize);
  return (
    <div className="page-wrap max-w-5xl py-14 md:py-20">
      <p className="eyebrow">Search the signal</p>
      <h1 className="font-display mt-3 text-5xl font-semibold tracking-[-.075em] md:text-6xl">Find your next read.</h1>
      <div className="mt-7"><SearchForm large initialQuery={query} initialCategory={category || ""} /></div>
      {!query ? (
        <p className="mt-8 text-sm text-muted">Search published reporting, AI tools, and topics. Drafts and private records are never included.</p>
      ) : (
        <div className="mt-10">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted">Results for <strong className="text-ink">“{query}”</strong></p><nav aria-label="Filter search by topic" className="flex flex-wrap gap-2"><a href={`/search?q=${encodeURIComponent(query)}`} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${!category ? "bg-ink text-white" : "border border-line bg-white text-muted"}`}>All topics</a>{CATEGORIES.map((item) => <a key={item.slug} href={`/search?q=${encodeURIComponent(query)}&category=${item.slug}`} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${category === item.slug ? "bg-ink text-white" : "border border-line bg-white text-muted"}`}>{item.name}</a>)}</nav></div>
          {tools.length > 0 && <section className="mb-10"><h2 className="section-title mb-5">Tools</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{tools.map((tool) => <ToolCard key={tool.id} tool={tool} />)}</div></section>}
          <section><h2 className="section-title mb-5">Stories</h2>{pageArticles.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{pageArticles.map((article) => <ArticleCard key={article.id} article={article} />)}</div> : <div className="rounded-xl border border-line bg-white p-6 text-sm text-muted">No published stories matched. Try a broader search.</div>}
            <div className="mt-8 flex justify-between">
              {page > 1 ? <a className="focus-ring rounded-full border border-line px-4 py-2 text-sm" href={`/search?q=${encodeURIComponent(query)}${category ? `&category=${category}` : ""}&page=${page - 1}`}>← Previous</a> : <span />}
              {hasOlder && <a className="focus-ring rounded-full border border-line px-4 py-2 text-sm" href={`/search?q=${encodeURIComponent(query)}${category ? `&category=${category}` : ""}&page=${page + 1}`}>More results →</a>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
