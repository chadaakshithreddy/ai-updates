"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, Search, X } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur">
      <div className="page-wrap">
        <div className="flex h-[72px] items-center justify-between gap-6">
          <Link href="/" className="focus-ring flex shrink-0 items-center gap-2 rounded-sm" aria-label="AI Updates home">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange font-display text-sm font-bold text-white">A</span>
            <span className="font-display text-[1.25rem] font-bold tracking-[-.06em]">AI <span className="text-orange-dark">Updates</span></span>
          </Link>
          <nav className="hidden items-center gap-5 lg:flex" aria-label="Main navigation">
            <Link className="text-sm font-semibold hover:text-orange-dark" href="/latest">Latest</Link>
            {CATEGORIES.map((category) => (
              <Link key={category.slug} className="whitespace-nowrap text-[.8rem] font-medium text-muted transition hover:text-ink" href={`/${category.slug}`}>
                {category.name}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/search" aria-label="Search stories" className="focus-ring flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-sand">
              <Search size={18} />
            </Link>
            <button type="button" className="focus-ring flex h-10 w-10 items-center justify-center rounded-full hover:bg-sand lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="grid gap-1 border-t border-line py-3 pb-5 lg:hidden" aria-label="Mobile navigation">
            <Link onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-sand" href="/latest">Latest stories</Link>
            {CATEGORIES.map((category) => (
              <Link key={category.slug} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-sand hover:text-ink" href={`/${category.slug}`}>
                {category.name}
              </Link>
            ))}
            <Link onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-sand hover:text-ink" href="/about">About AI Updates</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
