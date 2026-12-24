import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { NewsletterForm } from "@/components/newsletter-form";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-sand/50">
      <div className="page-wrap grid gap-12 py-14 md:grid-cols-[1.1fr_.9fr] md:items-start">
        <div>
          <Link href="/" className="font-display text-2xl font-bold tracking-[-.06em]">AI <span className="text-orange-dark">Updates</span></Link>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted">A calmer, clearer way to keep up with artificial intelligence. Independent in spirit, careful with facts.</p>
          <Link href="/about" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-orange-dark">Our editorial approach <ArrowUpRight size={14} /></Link>
        </div>
        <div>
          <p className="eyebrow mb-3">The daily signal</p>
          <p className="mb-4 text-sm text-muted">The most useful AI stories, in your inbox.</p>
          <NewsletterForm compact />
        </div>
      </div>
      <div className="page-wrap flex flex-col gap-2 border-t border-line py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>© {new Date().getFullYear()} AI Updates. Made for curious minds.</span>
        <div className="flex gap-5"><Link href="/about#standards">Editorial standards</Link><Link href="/admin/login">Admin</Link></div>
      </div>
    </footer>
  );
}
