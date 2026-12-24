import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { getPublishedArticles, getTools } from "@/lib/data";
import { ArticleCard } from "@/components/article-card";
import { ToolCard } from "@/components/tool-card";

export const revalidate = 300;
export function generateStaticParams() {
  return CATEGORIES.map(({ slug }) => ({ section: slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params;
  const category = getCategory(section);
  return category ? { title: category.name, description: category.description } : {};
}

export default async function TopicPage({ params, searchParams }: { params: Promise<{ section: string }>; searchParams: Promise<{ q?: string; category?: string; page?: string }> }) {
  const { section } = await params;
  const category = getCategory(section);
  if (!category) notFound();
  const query = await searchParams;
  const pageSize = 12;
  const page = Math.max(1, Math.min(1000, Number(query.page) || 1));
  const [articleResults, tools, allTools] = await Promise.all([
    getPublishedArticles({ category: section, search: section === "tools" ? query.q : undefined, limit: pageSize + 1, offset: (page - 1) * pageSize }),
    section === "tools" ? getTools({ search: query.q, category: query.category }) : Promise.resolve([]),
    section === "tools" ? getTools() : Promise.resolve([])
  ]);
  const hasOlder = articleResults.length > pageSize;
  const articles = articleResults.slice(0, pageSize);
  return (
    <div className="page-wrap py-12 md:py-16">
      <Link href="/latest" className="text-xs font-semibold text-orange-dark">← All AI updates</Link>
      <p className="eyebrow mt-7">Topic briefing</p>
      <h1 className="font-display mt-3 text-5xl font-semibold tracking-[-.075em] md:text-7xl">{category.name}</h1>
      <p className="mt-4 max-w-xl text-muted">{category.description}</p>
      {section === "tools" && (
        <section className="mt-10">
          <div className="mb-5 flex items-center justify-between"><h2 className="section-title">Editor-verified tools</h2><span className="text-xs text-muted">{tools.length} listings</span></div>
          <form action="/tools" className="mb-5 flex flex-wrap gap-2 rounded-xl border border-line bg-white p-3">
            <label className="sr-only" htmlFor="tool-search">Search tools</label><input id="tool-search" name="q" defaultValue={query.q} placeholder="Search AI tools…" className="focus-ring min-w-48 flex-1 rounded-full border border-line px-4 py-2 text-sm" />
            <label className="sr-only" htmlFor="tool-category">Filter tools by category</label><select id="tool-category" name="category" defaultValue={query.category || ""} className="focus-ring rounded-full border border-line bg-white px-4 py-2 text-sm"><option value="">All tool categories</option>{[...new Set(allTools.map((tool) => tool.category).filter((value): value is string => Boolean(value)))].map((value) => <option key={value} value={value}>{value}</option>)}</select>
            <button className="focus-ring rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">Filter</button>
          </form>
          {tools.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{tools.map((tool) => <ToolCard key={tool.id} tool={tool} />)}</div> : <div className="rounded-xl border border-dashed border-line bg-white p-6 text-sm text-muted">No verified listings yet. We do not add sample products or unreviewed claims.</div>}
        </section>
      )}
      <section className="mt-12">
        <div className="mb-5 flex items-end justify-between"><h2 className="section-title">Stories</h2><Link href="/search" className="inline-flex items-center gap-1 text-sm font-semibold text-orange-dark">Search <ArrowRight size={15} /></Link></div>
        {articles.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{articles.map((article) => <ArticleCard key={article.id} article={article} />)}</div> : <div className="rounded-2xl border border-dashed border-line bg-white/70 p-10 text-center"><p className="font-display text-2xl font-semibold tracking-[-.04em]">No stories in this section yet.</p><p className="mt-2 text-sm text-muted">As soon as a verified story is ready, it will appear here.</p></div>}
        <div className="mt-8 flex justify-between">
          {page > 1 ? <Link className="focus-ring rounded-full border border-line px-4 py-2 text-sm" href={`/${section}?page=${page - 1}`}>← Newer</Link> : <span />}
          {hasOlder && <Link className="focus-ring rounded-full border border-line px-4 py-2 text-sm" href={`/${section}?page=${page + 1}`}>Older →</Link>}
        </div>
      </section>
    </div>
  );
}
