import type { MetadataRoute } from "next";
import { courses } from "@/lib/courses";

const BASE = "https://everestacademycentre.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/our-school", "/faculty-and-staff", "/alumni", "/admissions", "/enrollment-options", "/courses", "/faq", "/contact", "/register"];
  return [
    ...pages.map((p) => ({ url: `${BASE}${p}`, changeFrequency: "monthly" as const, priority: p === "" ? 1 : 0.7 })),
    ...courses.map((c) => ({ url: `${BASE}/courses/${c.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
