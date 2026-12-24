import { BadgeCheck, ExternalLink } from "lucide-react";
import Link from "next/link";
import type { ToolListing } from "@/lib/types";

export function ToolCard({ tool }: { tool: ToolListing }) {
  return (
    <article className="flex flex-col rounded-[1.15rem] border border-line bg-white p-5 shadow-[0_8px_24px_rgba(29,27,25,.035)] transition hover:-translate-y-1 hover:shadow-card">
      <div className="flex items-start justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sand font-display text-lg font-bold text-orange-dark">{tool.name.slice(0, 1).toUpperCase()}</div>
        {tool.is_featured && <span className="eyebrow rounded-full bg-sand px-2.5 py-1">Featured</span>}
      </div>
      <h3 className="mt-4 flex items-center gap-1.5 font-display text-xl font-semibold tracking-[-.04em]">
        <Link href={`/tools/${tool.slug}`} className="hover:text-orange-dark">{tool.name}</Link>{tool.is_verified && <BadgeCheck aria-label="Verified listing" size={16} className="text-orange-dark" />}
      </h3>
      <p className="mt-1 text-[.68rem] font-semibold uppercase tracking-wide text-muted">{tool.is_verified ? "Verified listing" : "Unverified listing"}</p>
      {tool.category && <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-orange-dark">{tool.category}</p>}
      <p className="mt-3 flex-1 text-sm leading-6 text-muted">{tool.description}</p>
      {tool.features?.length ? <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-muted">{tool.features.slice(0, 2).map((feature) => <li key={feature}>{feature}</li>)}</ul> : null}
      <p className="mt-3 text-xs text-muted">Pricing: {tool.pricing_model && tool.pricing_model !== "unknown" ? tool.pricing_model : "not verified"}</p>
      <a href={tool.website_url} target="_blank" rel="noopener noreferrer" className="focus-ring mt-5 inline-flex items-center gap-2 self-start rounded-full border border-line px-4 py-2 text-sm font-semibold transition hover:border-orange hover:text-orange-dark">
        Visit website <ExternalLink size={14} />
      </a>
    </article>
  );
}
