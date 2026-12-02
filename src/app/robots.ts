import type { MetadataRoute } from "next";

// Staging must stay out of search engines. Set SITE_URL to the real domain at launch to allow indexing.
export default function robots(): MetadataRoute.Robots {
  const live = process.env.SITE_URL === "https://everestacademycentre.com";
  return live
    ? { rules: { userAgent: "*", allow: "/", disallow: ["/login", "/forgot", "/reset", "/portal", "/pay", "/print", "/api"] }, sitemap: "https://everestacademycentre.com/sitemap.xml" }
    : { rules: { userAgent: "*", disallow: "/" } };
}
