"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/portal/form";
import { audit, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { removeStored, saveUpload } from "@/lib/files";
import { slugify } from "@/lib/posts";

const text = (f: FormData, k: string, max: number) => {
  const v = String(f.get(k) ?? "").trim().slice(0, max);
  return v ? v : null;
};
const COVER_LIMITS = { maxBytes: 6 * 1024 * 1024, maxLabel: "6 MB", types: ["png", "jpg", "jpeg", "webp"], typesLabel: "JPG, PNG or WebP" };

function refresh() {
  updateTag("posts");
  revalidatePath("/blog", "layout");
  revalidatePath("/portal/blog");
}

/** Uploaded covers live in the private upload folder and are served from /media/blog/…; library covers are site images. */
const uploadedPath = (cover: string | null) => (cover?.startsWith("/media/blog/") ? `blog/${cover.slice("/media/blog/".length)}` : null);

export async function savePost(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const id = Number(f.get("id")) || 0;
  const existing = id ? await db.post.findUnique({ where: { id } }) : null;
  if (id && !existing) return { message: "That post no longer exists." };
  const title = text(f, "title", 160);
  const body = text(f, "body", 60000);
  if (!title || !body) return { message: "Give the post a title and some text." };
  const slug = slugify(text(f, "slug", 90) ?? title);
  if (!slug) return { message: "The web address needs at least one letter or number." };
  if (await db.post.count({ where: { slug, NOT: { id } } })) return { message: "Another post already uses that web address. Change the address." };

  let coverImage = existing?.coverImage ?? null;
  try {
    const upload = await saveUpload(f.get("coverFile"), "blog", COVER_LIMITS);
    const picked = text(f, "cover", 200);
    if (upload) {
      await removeStored(uploadedPath(coverImage));
      coverImage = `/media/${upload.storedPath}`;
    } else if (picked && /^\/(images|blog|courses)\/[\w.-]+\.webp$/.test(picked)) {
      if (picked !== coverImage) await removeStored(uploadedPath(coverImage));
      coverImage = picked;
    }
  } catch (e) {
    return { message: e instanceof Error ? e.message : "The cover image could not be uploaded." };
  }

  const publish = f.get("publish") === "on";
  const data = { title, slug, body, excerpt: text(f, "excerpt", 300), authorName: text(f, "authorName", 80), coverImage, publishedAt: publish ? (existing?.publishedAt ?? new Date()) : null };
  const post = existing ? await db.post.update({ where: { id }, data }) : await db.post.create({ data });
  await audit(user, existing ? "update" : "create", "Post", post.id, title);
  refresh();
  if (!existing) redirect(`/portal/blog?edit=${post.id}`);
  return { ok: true, message: publish ? "Saved. The post is live on the website." : "Saved as a draft. It is not on the website." };
}

export async function deletePost(f: FormData) {
  const user = await requireAdmin();
  const id = Number(f.get("id")) || 0;
  const post = id ? await db.post.findUnique({ where: { id } }) : null;
  if (!post) return;
  await db.post.delete({ where: { id } });
  await removeStored(uploadedPath(post.coverImage));
  await audit(user, "delete", "Post", id, post.title);
  refresh();
  redirect("/portal/blog");
}
