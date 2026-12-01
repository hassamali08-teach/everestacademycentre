import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ChevronRight } from "lucide-react";
import { PostBody } from "@/components/post-body";
import { Reveal } from "@/components/reveal";
import { CtaBand } from "@/components/ui";
import { postBySlug, postDate, publishedPosts, readingMinutes } from "@/lib/posts";

export async function generateStaticParams() {
  const posts = await publishedPosts();
  // The build needs at least one entry; a placeholder simply renders "not found".
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "welcome" }];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = await postBySlug((await params).slug);
  if (!post) return { title: "Article not found" };
  return { title: post.title, description: post.excerpt ?? undefined, openGraph: { type: "article", title: post.title, description: post.excerpt ?? undefined, images: post.coverImage ? [post.coverImage] : undefined, publishedTime: post.publishedAt?.toISOString() } };
}

export default async function BlogPost({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await postBySlug(slug);
  if (!post) notFound();
  const others = (await publishedPosts()).filter((p) => p.id !== post.id).slice(0, 3);
  const jsonLd = { "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, datePublished: post.publishedAt?.toISOString(), author: { "@type": "Organization", name: post.authorName ?? "Everest Academy Centre" }, image: post.coverImage ? `https://everestacademycentre.com${post.coverImage}` : undefined };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article>
        <header className="relative -mt-[74px] overflow-hidden bg-sand pt-[74px]">
          <div className="dotgrid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_65%)]" aria-hidden />
          <div className="container-x relative max-w-4xl pb-10 pt-12 text-center sm:pt-16">
            <Reveal y={10}>
              <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center justify-center gap-1.5 text-[0.8rem] text-muted">
                <Link href="/" className="hover:text-navy-900">
                  Home
                </Link>
                <ChevronRight className="size-3.5" />
                <Link href="/blog" className="hover:text-navy-900">
                  Blog
                </Link>
              </nav>
              <p className="eyebrow">
                {postDate(post.publishedAt)} · {readingMinutes(post.body)} min read
              </p>
            </Reveal>
            <Reveal delay={0.08}>
              <h1 className="h-display mx-auto mt-4 max-w-3xl text-navy-900">{post.title}</h1>
            </Reveal>
            {post.excerpt && (
              <Reveal delay={0.16}>
                <p className="lead mx-auto mt-5 max-w-2xl">{post.excerpt}</p>
              </Reveal>
            )}
          </div>
          {post.coverImage && (
            <Reveal delay={0.2} className="container-x relative max-w-5xl">
              <div className="relative aspect-[16/8.5] overflow-hidden rounded-[1.75rem] shadow-lift">
                <Image src={post.coverImage} alt="" fill priority sizes="(min-width:1024px) 960px, 100vw" unoptimized={post.coverImage.startsWith("/media/")} className="object-cover" />
              </div>
            </Reveal>
          )}
          <div className="h-12 bg-gradient-to-b from-transparent to-white" />
        </header>

        <div className="bg-white">
          <div className="container-x max-w-3xl pb-20 pt-6">
            <PostBody body={post.body} />
            <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
              <p className="text-sm text-muted">Written by {post.authorName ?? "Everest Academy Centre"}</p>
              <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 hover:text-sky-600">
                <ArrowLeft className="size-4" /> All articles
              </Link>
            </div>
          </div>
        </div>
      </article>

      {others.length > 0 && (
        <section className="bg-sand py-20">
          <div className="container-x">
            <h2 className="h-section text-navy-900">
              Keep <span className="accent">reading.</span>
            </h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((p) => (
                <Link key={p.id} href={`/blog/${p.slug}`} className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lift">
                  <div className="relative aspect-[16/10] overflow-hidden bg-ice">{p.coverImage && <Image src={p.coverImage} alt="" fill sizes="(min-width:1024px) 33vw, 100vw" unoptimized={p.coverImage.startsWith("/media/")} className="object-cover transition duration-700 group-hover:scale-[1.04]" />}</div>
                  <div className="p-6">
                    <p className="text-[0.8rem] text-muted">{postDate(p.publishedAt)}</p>
                    <h3 className="mt-2 text-lg font-semibold leading-snug tracking-tight text-navy-900">{p.title}</h3>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600">
                      Read more <ArrowUpRight className="size-4" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      <CtaBand />
    </>
  );
}
