import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, BadgeCheck, ExternalLink } from "lucide-react";
import { getToolBySlug } from "@/lib/data";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tool = await getToolBySlug(slug);
  return tool ? { title: tool.name, description: tool.description } : {};
}

export default async function ToolDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = await getToolBySlug(slug);
  if (!tool) notFound();
  return (
    <div className="page-wrap max-w-4xl py-12 md:py-16">
      <Link href="/tools" className="focus-ring inline-flex items-center gap-2 rounded-sm text-sm font-semibold text-orange-dark"><ArrowLeft size={16} /> Back to AI tools</Link>
      <article className="mt-8 rounded-[1.75rem] border border-line bg-white p-7 shadow-card md:p-12">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sand font-display text-2xl font-bold text-orange-dark">{tool.name.slice(0, 1).toUpperCase()}</div>
        <p className="eyebrow mt-6">{tool.category || "AI tool"}</p>
        <h1 className="font-display mt-2 flex flex-wrap items-center gap-2 text-4xl font-semibold tracking-[-.07em] md:text-6xl">{tool.name}{tool.is_verified && <BadgeCheck aria-label="Verified by AI Updates" className="text-orange-dark" size={24} />}</h1>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{tool.is_verified ? "Verified listing" : "Unverified listing"}</p>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-muted">{tool.description}</p>
        <p className="mt-4 text-sm text-muted">Pricing: {tool.pricing_model && tool.pricing_model !== "unknown" ? tool.pricing_model : "not verified; see provider"}</p>
        {tool.features?.length ? <section className="mt-7"><h2 className="font-display text-lg font-semibold">Features</h2><ul className="mt-3 grid gap-2 sm:grid-cols-2">{tool.features.map((feature) => <li key={feature} className="rounded-xl border border-line bg-cream px-4 py-3 text-sm">{feature}</li>)}</ul></section> : null}
        <a href={tool.website_url} target="_blank" rel="noopener noreferrer" className="focus-ring mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-white hover:bg-orange-dark">Visit the official website <ExternalLink size={15} /></a>
        <p className="mt-3 break-all text-xs text-muted">Destination: {tool.website_url}</p>
        <div className="mt-10 border-t border-line pt-5 text-xs leading-5 text-muted"><ArrowUpRight className="mr-1 inline text-orange-dark" size={13} /> Listings are information, not endorsements. Review the provider’s terms and privacy policy before using any AI product.</div>
      </article>
    </div>
  );
}
