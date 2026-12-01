/**
 * Adds the three genuine articles from the old WordPress site to the blog.
 * Safe to run more than once: a post whose web address already exists is left alone.
 *   node --env-file=.env --import tsx scripts/seed-blog.mts
 */
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const posts: { slug: string; title: string; excerpt: string; body: string; coverImage: string; authorName: string; publishedAt: string }[] = JSON.parse(readFileSync(new URL("../src/content/blog-seed.json", import.meta.url), "utf8"));

for (const p of posts) {
  const exists = await db.post.count({ where: { slug: p.slug } });
  if (exists) {
    console.log(`kept   ${p.slug}`);
    continue;
  }
  await db.post.create({ data: { ...p, publishedAt: new Date(p.publishedAt) } });
  console.log(`added  ${p.slug}`);
}
console.log(`${await db.post.count()} posts in the blog.`);
await db.$disconnect();
