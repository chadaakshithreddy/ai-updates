import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://aiupdates.example";
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/admin", "/api/cron"] },
    sitemap: `${base}/sitemap.xml`
  };
}
