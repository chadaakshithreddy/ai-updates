export type Article = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  explanation: string | null;
  what_happened: string | null;
  why_it_matters: string | null;
  highlights: string[] | null;
  tags?: string[] | null;
  author_name?: string | null;
  image_attribution?: string | null;
  summary_origin?: "ai_generated" | "editor_written" | "publisher_excerpt" | "unknown" | null;
  coverage_count?: number;
  coverage_sources?: string[];
  image_url: string | null;
  canonical_url: string;
  source_published_at: string | null;
  published_at: string | null;
  created_at: string;
  read_time_minutes: number | null;
  status: "draft" | "pending_review" | "published" | "rejected";
  category_id: string | null;
  categories?: { name: string; slug: string } | null;
  sources?: { name: string; homepage_url: string | null } | null;
};

export type ToolListing = {
  id: string;
  name: string;
  slug: string;
  description: string;
  website_url: string;
  category: string | null;
  is_featured: boolean;
  is_verified: boolean;
  features?: string[];
  pricing_model?: "free" | "paid" | "freemium" | "unknown";
};

export type FeedItem = {
  title: string;
  link: string;
  isoDate?: string;
  author?: string;
  categories?: string[];
  imageUrl?: string;
  contentSnippet?: string;
  content?: string;
  enclosure?: { url?: string };
};
