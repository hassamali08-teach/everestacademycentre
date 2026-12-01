import type { MetadataRoute } from "next";
import { courses } from "@/lib/courses";
import { publishedPosts } from "@/lib/posts";

const BASE = "https://everestacademycentre.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await publishedPosts();
  const pages = ["", "/our-school", "/faculty-and-staff", "/alumni", "/admissions", "/enrollment-options", "/courses", "/blog", "/faq", "/contact", "/register"];
  return [
    ...pages.map((p) => ({ url: `${BASE}${p}`, changeFrequency: "monthly" as const, priority: p === "" ? 1 : 0.7 })),
    ...courses.map((c) => ({ url: `${BASE}/courses/${c.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...posts.map((p) => ({ url: `${BASE}/blog/${p.slug}`, lastModified: p.publishedAt ?? undefined, changeFrequency: "yearly" as const, priority: 0.5 })),
  ];
}
