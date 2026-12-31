import type { MetadataRoute } from "next";

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  // Tables are private and short-lived, so search engines stay out of them.
  return { rules: { userAgent: "*", allow: "/", disallow: ["/play/", "/api/"] }, sitemap: `${site}/sitemap.xml` };
}
