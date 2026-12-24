import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CircleCheck, Newspaper, ShieldCheck } from "lucide-react";

export const metadata: Metadata = { title: "About AI Updates" };

export default function AboutPage() {
  return (
    <div className="page-wrap max-w-4xl py-14 md:py-20">
      <p className="eyebrow">About us</p>
      <h1 className="font-display mt-4 max-w-3xl text-5xl font-semibold leading-[1.04] tracking-[-.075em] md:text-7xl">AI is too important for more noise.</h1>
      <p className="mt-6 max-w-2xl text-lg leading-8 text-muted">AI Updates is an independent discovery and briefing platform for people who want to understand what is changing in artificial intelligence—and why it matters.</p>
      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[["Source first", "Every published story links back to its original publisher."], ["Human review", "Automation helps with triage and summaries; editors decide what gets published."], ["Plain language", "We explain technical developments without flattening the nuance."]].map(([title, copy]) => <div key={title} className="rounded-2xl border border-line bg-white p-5"><CircleCheck className="text-orange-dark" size={20} /><h2 className="font-display mt-4 text-lg font-semibold">{title}</h2><p className="mt-2 text-sm leading-6 text-muted">{copy}</p></div>)}
      </div>
      <section id="standards" className="mt-16 scroll-mt-24 rounded-[1.5rem] bg-sand p-7 md:p-10">
        <p className="eyebrow">Our standards</p>
        <h2 className="font-display mt-3 text-3xl font-semibold tracking-[-.055em]">How the reporting works</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div><ShieldCheck className="text-orange-dark" /><h3 className="font-display mt-3 font-semibold">No made-up stories</h3><p className="mt-2 text-sm leading-6 text-muted">We ingest only publisher-approved RSS or API sources configured by an administrator. We keep the original link and publication date, and do not fabricate quotes, claims, or citations.</p></div>
          <div><Newspaper className="text-orange-dark" /><h3 className="font-display mt-3 font-semibold">Review before publication</h3><p className="mt-2 text-sm leading-6 text-muted">Newly collected stories enter a private review queue by default. AI-generated summaries are original editorial aids, not substitutes for the source article.</p></div>
        </div>
        <p className="mt-7 border-t border-line pt-5 text-xs leading-5 text-muted">Listings in the AI tools directory are explicitly labeled as verified or unverified. Empty sections mean there is no reviewed content yet—not an invitation to invent it.</p>
      </section>
      <Link href="/latest" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-orange-dark">Explore the latest <ArrowRight size={15} /></Link>
    </div>
  );
}
