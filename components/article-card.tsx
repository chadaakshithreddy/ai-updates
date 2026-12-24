import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Clock3 } from "lucide-react";
import type { Article } from "@/lib/types";

function formatDate(value: string | null) {
  if (!value) return "Date not provided";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

export function ArticleCard({ article, featured = false }: { article: Article; featured?: boolean }) {
  return (
    <article className={`group overflow-hidden rounded-[1.25rem] border border-line bg-white shadow-[0_8px_24px_rgba(29,27,25,.035)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_34px_rgba(29,27,25,.08)] ${featured ? "md:grid md:grid-cols-[1fr_1.1fr]" : ""}`}>
      {article.image_url ? (
        <Link href={`/article/${article.slug}`} aria-label={`Read ${article.title}`} className={`relative block overflow-hidden bg-sand ${featured ? "min-h-64 md:min-h-full" : "aspect-[1.72]"}`}>
          <Image unoptimized fill sizes={featured ? "(max-width: 768px) 100vw, 55vw" : "(max-width: 768px) 100vw, 33vw"} src={article.image_url} alt="" className="object-cover transition duration-500 group-hover:scale-[1.025]" />
        </Link>
      ) : (
        <Link href={`/article/${article.slug}`} aria-label={`Read ${article.title}`} className={`paper-grid flex items-center justify-center ${featured ? "min-h-64 md:min-h-full" : "aspect-[1.72]"}`}>
          <span className="font-display text-5xl font-bold tracking-[-.08em] text-orange/70">AI<span className="text-ink/60">.</span></span>
        </Link>
      )}
      <div className={`flex flex-col ${featured ? "justify-center p-7 md:p-10" : "p-5"}`}>
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          {article.categories?.slug && <Link href={`/${article.categories.slug}`} className="eyebrow">{article.categories.name}</Link>}
          <span className="text-xs text-muted">{formatDate(article.source_published_at)}</span>
          {(article.coverage_count ?? 0) > 1 && <span className="text-xs font-medium text-orange-dark">{article.coverage_count} publishers</span>}
        </div>
        <h3 className={`font-display font-semibold leading-[1.16] tracking-[-.045em] ${featured ? "text-3xl md:text-[2.65rem]" : "text-xl"}`}>
          <Link href={`/article/${article.slug}`} className="focus-ring rounded-sm group-hover:text-orange-dark">{article.title}</Link>
        </h3>
        {article.summary && <div className="mt-3">
          {article.summary_origin && article.summary_origin !== "unknown" && <p className="mb-1 text-[.62rem] font-semibold uppercase tracking-wide text-muted">{article.summary_origin === "publisher_excerpt" ? "Publisher excerpt" : article.summary_origin === "ai_generated" ? "AI-generated summary" : "Editor-written summary"}</p>}
          <p className={`leading-6 text-muted ${featured ? "max-w-xl text-[.98rem]" : "line-clamp-3 text-sm"}`}>{article.summary}</p>
        </div>}
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted">
          <span>{article.sources?.name || "AI Updates"}</span>
          <span className="flex items-center gap-1"><Clock3 size={13} /> {article.read_time_minutes || 3} min read</span>
          {featured && <ArrowUpRight size={16} className="text-orange-dark" />}
        </div>
      </div>
    </article>
  );
}
