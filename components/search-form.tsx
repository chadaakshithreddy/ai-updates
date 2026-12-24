import { Search } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";

export function SearchForm({ initialQuery = "", large = false, initialCategory = "" }: { initialQuery?: string; large?: boolean; initialCategory?: string }) {
  return (
    <form action="/search" role="search" className={`flex w-full items-center gap-3 border border-line bg-white ${large ? "flex-wrap rounded-2xl px-5 py-4 shadow-sm md:flex-nowrap" : "rounded-full px-4 py-2.5"}`}>
      <Search className="shrink-0 text-muted" size={large ? 21 : 18} />
      <label htmlFor={large ? "main-search" : "nav-search"} className="sr-only">Search AI news</label>
      <input id={large ? "main-search" : "nav-search"} name="q" defaultValue={initialQuery} placeholder="Search AI news, models, companies…" className="focus-ring min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted/70" />
      {large && <label className="sr-only" htmlFor="search-category">Filter by topic</label>}
      {large && <select id="search-category" name="category" defaultValue={initialCategory} className="focus-ring rounded-full border border-line bg-white px-3 py-2 text-sm text-muted"><option value="">All topics</option>{CATEGORIES.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}</select>}
      {large && <button className="focus-ring rounded-full bg-orange px-5 py-2 text-sm font-semibold text-white hover:bg-orange-dark">Search</button>}
    </form>
  );
}
