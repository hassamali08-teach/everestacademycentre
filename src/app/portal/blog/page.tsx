import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";
import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { deletePost, savePost } from "./actions";

export const metadata = { title: "Blog" };

const LIBRARY = [
  ["/blog/critical-thinking.webp", "Student thinking"],
  ["/blog/curiosity.webp", "Curious learner"],
  ["/images/student-desk.webp", "Student at a desk"],
  ["/images/study-group.webp", "Study group"],
  ["/images/students-library.webp", "Students in a library"],
  ["/images/library-study.webp", "Library study"],
  ["/images/home-study.webp", "Studying at home"],
  ["/images/reading.webp", "Reading"],
  ["/images/tutor.webp", "Tutor and student"],
  ["/images/graduates.webp", "Graduates"],
  ["/images/student-focus.webp", "Focused student"],
  ["/images/friends.webp", "Friends"],
];

export default async function BlogAdmin({ searchParams }: PageProps<"/portal/blog">) {
  const user = await requireAdmin();
  const sp = await searchParams;
  const posts = await db.post.findMany({ orderBy: [{ publishedAt: { sort: "desc", nulls: "first" } }, { id: "desc" }] });
  const editing = posts.find((p) => p.id === Number(sp.edit)) ?? null;
  const writing = editing || sp.new === "1";

  return (
    <>
      <PageTitle title="Blog" sub="Articles on the public website. A draft stays hidden until you publish it.">
        <a href="/blog" target="_blank" rel="noreferrer" className="p-btn-ghost">
          <ExternalLink className="size-4" /> View blog
        </a>
        <Link href="/portal/blog?new=1" className="p-btn-primary">
          <Plus className="size-4" /> New post
        </Link>
      </PageTitle>

      <div className={`grid gap-6 ${writing ? "xl:grid-cols-[22rem_1fr]" : ""}`}>
        <Card title={`Posts (${posts.length})`} className="self-start">
          {posts.length ? (
            <ul className="divide-y divide-line">
              {posts.map((p) => (
                <li key={p.id}>
                  <Link href={`/portal/blog?edit=${p.id}`} className={`flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-ice/60 ${editing?.id === p.id ? "bg-ice" : ""}`}>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-navy-900">{p.title}</span>
                      <span className="block text-xs text-muted">{p.publishedAt ? `Published ${fmtDate(p.publishedAt)}` : `Draft, edited ${fmtDate(p.updatedAt)}`}</span>
                    </span>
                    <Badge value={p.publishedAt ? "ACTIVE" : "INACTIVE"} label={p.publishedAt ? "Live" : "Draft"} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No posts yet" hint="Write the first article with New post." />
          )}
        </Card>

        {writing && (
          <Card title={editing ? "Edit post" : "New post"}>
            <ActionForm key={editing?.id ?? "new"} action={savePost} className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
              {editing && <input type="hidden" name="id" value={editing.id} />}
              <label className="block sm:col-span-2">
                <span className="p-label">Title</span>
                <input name="title" required maxLength={160} defaultValue={editing?.title ?? ""} className="p-input !py-3 text-lg font-semibold" />
              </label>
              <label className="block sm:col-span-2">
                <span className="p-label">Short summary</span>
                <textarea name="excerpt" rows={2} maxLength={300} defaultValue={editing?.excerpt ?? ""} className="p-input" />
                <span className="mt-1 block text-xs text-muted">Shown on the blog page and in search results. One or two sentences.</span>
              </label>
              <label className="block sm:col-span-2">
                <span className="p-label">Article</span>
                <textarea name="body" required rows={18} maxLength={60000} defaultValue={editing?.body ?? ""} className="p-input font-mono text-[0.9rem] leading-relaxed" />
                <span className="mt-1 block text-xs text-muted">
                  Leave an empty line between paragraphs. Start a line with <b>##</b> for a heading, <b>-</b> for a bullet or <b>1.</b> for a numbered item. Wrap words in <b>**two stars**</b> for bold. Links: [text](https://address).
                </span>
              </label>
              <label className="block">
                <span className="p-label">Cover image from the library</span>
                <select name="cover" defaultValue={editing?.coverImage && !editing.coverImage.startsWith("/media/") ? editing.coverImage : ""} className="p-input">
                  <option value="">{editing?.coverImage?.startsWith("/media/") ? "Keep the uploaded image" : "Choose an image"}</option>
                  {LIBRARY.map(([path, label]) => (
                    <option key={path} value={path}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="p-label">Or upload a cover image</span>
                <input name="coverFile" type="file" accept=".jpg,.jpeg,.png,.webp" className="p-input !py-2 text-sm" />
                <span className="mt-1 block text-xs text-muted">Wide photo, JPG, PNG or WebP, up to 6 MB. Only use photos the school has the right to publish.</span>
              </label>
              <label className="block">
                <span className="p-label">Author</span>
                <input name="authorName" maxLength={80} defaultValue={editing?.authorName ?? "Everest Academy Centre"} className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Web address</span>
                <input name="slug" maxLength={90} defaultValue={editing?.slug ?? ""} placeholder="made from the title" className="p-input font-mono text-sm" />
                <span className="mt-1 block text-xs text-muted">everestacademycentre.com/blog/…</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm font-medium text-navy-900 sm:col-span-2">
                <input type="checkbox" name="publish" defaultChecked={!!editing?.publishedAt} className="size-4 accent-navy-900" /> Publish on the website
              </label>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <Submit>{editing ? "Save post" : "Create post"}</Submit>
                {editing?.publishedAt && (
                  <a href={`/blog/${editing.slug}`} target="_blank" rel="noreferrer" className="p-btn-ghost">
                    <ExternalLink className="size-4" /> View on website
                  </a>
                )}
              </div>
            </ActionForm>
            {editing && (
              <form action={deletePost} className="border-t border-line px-5 py-3 sm:px-6">
                <input type="hidden" name="id" value={editing.id} />
                <Submit className="text-sm font-semibold text-red-600 hover:underline" confirm={`Delete "${editing.title}" for good? This cannot be undone.`}>
                  Delete this post
                </Submit>
              </form>
            )}
          </Card>
        )}
      </div>
      <p className="mt-4 text-xs text-muted">Signed in as {user.name}. Only administrators can write and publish posts.</p>
    </>
  );
}
