import Link from "next/link";
import { ArrowDownRight, ArrowRight, BookOpenText, Sparkles } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";
import { getPublishedArticles, getTools, getDailyEdition, getTrendingArticles } from "@/lib/data";
import { ArticleCard } from "@/components/article-card";
import { SectionHeading } from "@/components/section-heading";
import { NewsletterForm } from "@/components/newsletter-form";
import { ToolCard } from "@/components/tool-card";
import { FadeIn } from "@/components/fade-in";

export const revalidate = 300;

export default async function HomePage() {
  const [articles, tools, edition, topicArticles, trending] = await Promise.all([
    getPublishedArticles({ limit: 12 }),
    getTools(),
    getDailyEdition(),
    Promise.all(CATEGORIES.filter((category) => category.slug !== "tools")
      .map((category) => getPublishedArticles({ category: category.slug, limit: 2 }))),
    getTrendingArticles()
  ]);
  const featured = articles[0];
  const recent = featured ? articles.slice(1, 4) : articles.slice(0, 3);
  const featuredTools = tools.slice(0, 3);
  const topicShelves = CATEGORIES.filter((category) => category.slug !== "tools")
    .map((category, index) => ({ category, articles: topicArticles[index] }))
    .filter((shelf) => shelf.articles.length);

  return (
    <>
      <section className="page-wrap pt-12 pb-14 md:pt-20 md:pb-20">
        <div className="grid gap-8 lg:grid-cols-[1.05fr_.95fr] lg:items-end">
          <FadeIn>
            <p className="eyebrow flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-orange" /> The daily signal in AI</p>
            <h1 className="font-display mt-5 max-w-3xl text-[clamp(3.2rem,8vw,7.2rem)] font-semibold leading-[.9] tracking-[-.085em]">
              AI is moving.<br /><span className="text-orange-dark">Stay in focus.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-7 text-muted">The most important shifts in artificial intelligence, explained with clarity and care.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/latest" className="focus-ring inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-orange-dark">Explore the latest <ArrowRight size={16} /></Link>
              <Link href="/about#standards" className="focus-ring rounded-full px-5 py-3.5 text-sm font-semibold text-muted hover:text-ink">How we cover AI <ArrowDownRight className="ml-1 inline" size={16} /></Link>
            </div>
          </FadeIn>
          <FadeIn delay={0.1} className="relative">
            <div className="paper-grid relative min-h-[310px] overflow-hidden rounded-[2rem] border border-line p-7 md:min-h-[380px] md:p-10">
              <div className="absolute -right-7 -top-10 h-48 w-48 rounded-full border border-orange/30" />
              <div className="absolute -right-1 top-6 h-36 w-36 rounded-full border border-orange/20" />
              <div className="relative flex h-full min-h-[250px] flex-col justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange text-white"><Sparkles size={21} /></span>
                <div>
                  <p className="eyebrow">Good information, less noise</p>
                  <p className="font-display mt-2 max-w-md text-3xl font-semibold leading-tight tracking-[-.06em] md:text-[2.6rem]">A curious, human read on a fast-moving field.</p>
                </div>
                <div className="mt-7 flex items-center gap-3 text-xs font-medium text-muted"><span className="h-px w-8 bg-orange" /> Stories with sources. Context without the hype.</div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      <section className="page-wrap pb-16">
        {featured ? (
          <>
            <SectionHeading title="In focus" description="A clear-eyed look at what matters now." href="/latest" />
            <div className="grid gap-5 lg:grid-cols-[1.65fr_.85fr]">
              <ArticleCard article={featured} featured />
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
                {recent.slice(0, 2).map((article) => <ArticleCard key={article.id} article={article} />)}
              </div>
            </div>
            {recent[2] && <div className="mt-5 max-w-[calc(66%-10px)]"><ArticleCard article={recent[2]} /></div>}
          </>
        ) : (
          <div className="rounded-[1.5rem] border border-dashed border-line bg-white/70 px-6 py-12 text-center">
            <p className="eyebrow">A thoughtful start</p>
            <h2 className="font-display mt-3 text-2xl font-semibold tracking-[-.05em]">The first edition is being prepared.</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted">No stories are shown until a verified source has been reviewed and an editor approves publication.</p>
            <Link href="/about#standards" className="mt-5 inline-block text-sm font-semibold text-orange-dark underline underline-offset-4">Read our editorial standards</Link>
          </div>
        )}
      </section>

      <section className="border-y border-line bg-sand/45 py-14 md:py-16">
        <div className="page-wrap">
          <SectionHeading title="Explore the field" description="Follow the parts of AI you care about." />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {CATEGORIES.map((category, index) => (
              <Link key={category.slug} href={`/${category.slug}`} className="focus-ring group rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-1 hover:border-orange/60 hover:shadow-card">
                <span className="font-display text-xs font-bold tracking-widest text-orange-dark">0{index + 1}</span>
                <h3 className="font-display mt-5 text-lg font-semibold tracking-[-.04em] group-hover:text-orange-dark">{category.name}</h3>
                <p className="mt-2 text-xs leading-5 text-muted">{category.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="page-wrap py-16">
        <div className="grid gap-9 lg:grid-cols-[1fr_1.7fr]">
          <div>
            <p className="eyebrow">Today, at a glance</p>
            <h2 className="section-title mt-3">The daily edition</h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">A short path through the stories worth your attention. Updated as reporting is reviewed.</p>
            <Link href="/latest" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-orange-dark">Read all latest stories <ArrowRight size={15} /></Link>
          </div>
          {edition?.articles.length ? (
            <ol className="divide-y divide-line border-y border-line">
              {edition.articles.slice(0, 4).map((article, index) => (
                <li key={article.id} className="flex gap-4 py-4">
                  <span className="font-display pt-1 text-sm font-semibold text-orange-dark">0{index + 1}</span>
                  <div><Link href={`/article/${article.slug}`} className="font-display text-lg font-semibold leading-snug tracking-[-.035em] hover:text-orange-dark">{article.title}</Link><p className="mt-1 text-xs text-muted">{article.categories?.name || "AI Update"} · {article.sources?.name || "Source listed"}</p></div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="flex min-h-44 items-center justify-center rounded-2xl border border-line bg-white px-6 text-center">
              <p className="max-w-sm text-sm leading-6 text-muted"><BookOpenText className="mx-auto mb-2 text-orange-dark" size={22} />Your edition will appear here once reviewed reporting is available.</p>
            </div>
          )}
        </div>
      </section>

      <section className="page-wrap pb-16">
        <SectionHeading title="The latest" description="Fresh reporting, original context, and links back to the source." href="/latest" />
        {articles.length ? <div className="grid gap-5 md:grid-cols-3">{articles.slice(0, 3).map((article) => <ArticleCard key={article.id} article={article} />)}</div> : <p className="rounded-xl bg-white px-5 py-6 text-sm text-muted">New stories will appear here after editorial review.</p>}
      </section>

      <section className="page-wrap pb-16">
        <SectionHeading title="Trending AI stories" description="Ranked by coverage across independent publishers, not clicks or page views." href="/latest" />
        {trending.length ? (
          <div className="grid gap-5 md:grid-cols-3">{trending.map((article) => <ArticleCard key={article.id} article={article} />)}</div>
        ) : (
          <p className="rounded-xl border border-dashed border-line bg-white px-5 py-6 text-sm leading-6 text-muted">There is not enough cross-publisher coverage to identify a trend yet. We do not invent popularity rankings.</p>
        )}
      </section>

      {topicShelves.length > 0 && <section className="page-wrap pb-16">
        <SectionHeading title="Across the field" description="Recent reporting, grouped by the parts of AI you follow." />
        <div className="grid gap-8 md:grid-cols-2">
          {topicShelves.map(({ category, articles: stories }) => <div key={category.slug}>
            <div className="mb-3 flex items-baseline justify-between"><h3 className="font-display text-xl font-semibold tracking-[-.04em]">{category.name}</h3><Link href={`/${category.slug}`} className="text-xs font-semibold text-orange-dark">More →</Link></div>
            <div className="grid gap-3">{stories.map((story) => <ArticleCard key={story.id} article={story} />)}</div>
          </div>)}
        </div>
      </section>}

      <section className="page-wrap pb-16">
        <div className="flex items-end justify-between gap-5">
          <div><p className="eyebrow">Useful by design</p><h2 className="section-title mt-2">AI tools worth a look</h2><p className="mt-2 text-sm text-muted">Clearly labeled listings with a direct route to their makers.</p></div>
          <Link href="/tools" className="hidden items-center gap-1 text-sm font-semibold text-orange-dark sm:inline-flex">Browse directory <ArrowRight size={15} /></Link>
        </div>
        {featuredTools.length ? <div className="mt-6 grid gap-4 md:grid-cols-3">{featuredTools.map((tool) => <ToolCard key={tool.id} tool={tool} />)}</div> : <div className="mt-6 rounded-xl border border-dashed border-line px-5 py-6 text-sm text-muted">The directory is empty for now. Listings appear only after an editor verifies them.</div>}
      </section>

      <section className="page-wrap pb-20">
        <div className="rounded-[1.8rem] bg-ink px-6 py-10 text-white md:grid md:grid-cols-[1fr_1fr] md:items-center md:gap-10 md:px-12 md:py-12">
          <div><p className="eyebrow !text-orange">A little clarity, daily</p><h2 className="font-display mt-3 text-3xl font-semibold tracking-[-.06em] md:text-4xl">Make room for the signal.</h2><p className="mt-3 max-w-md text-sm leading-6 text-white/65">One considered email. The developments, context, and sources you can actually use.</p></div>
          <div className="mt-6 md:mt-0"><NewsletterForm /></div>
        </div>
      </section>
    </>
  );
}
