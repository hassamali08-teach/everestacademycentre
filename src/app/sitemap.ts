import type { MetadataRoute } from "next";

const BASE = "https://everestacademycentre.com";

/** Informational pages only. Sign-in, portal and retired pages are deliberately left out. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/our-school", "/faculty-and-staff", "/alumni", "/admissions", "/enrollment-options", "/tuition-fees", "/courses", "/contact"];
  return pages.map((p) => ({ url: `${BASE}${p}`, changeFrequency: "monthly" as const, priority: p === "" ? 1 : 0.7 }));
}
