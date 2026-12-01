import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";

/** Blog posts for the public website. Cached, and refreshed the moment a post is saved in the portal. */

export async function publishedPosts() {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");
  return db.post.findMany({ where: { publishedAt: { not: null, lte: new Date() } }, orderBy: { publishedAt: "desc" }, select: { id: true, slug: true, title: true, excerpt: true, coverImage: true, authorName: true, publishedAt: true, body: true } });
}

/** Looked up on its own (not from the cached list), so a post published after the last build is found straight away. */
export async function postBySlug(slug: string) {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");
  return db.post.findFirst({ where: { slug, publishedAt: { not: null, lte: new Date() } }, select: { id: true, slug: true, title: true, excerpt: true, coverImage: true, authorName: true, publishedAt: true, body: true } });
}

export const readingMinutes = (body: string) => Math.max(1, Math.round(body.split(/\s+/).length / 220));
export const postDate = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "long", day: "numeric", timeZone: "America/Toronto" }).format(d) : "");

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
