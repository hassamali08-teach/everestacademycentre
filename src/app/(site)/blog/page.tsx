import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { CtaBand, PageHero } from "@/components/ui";
import { postDate, publishedPosts, readingMinutes } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Blog",
  description: "Study advice and school news from Everest Academy Centre: study routines, critical thinking, curiosity and getting the most out of online learning.",
};

export default async function Blog() {
  const posts = await publishedPosts();
  const [lead, ...rest] = posts;

  return (
    <>
      <PageHero eyebrow="Blog" title="Ideas for" accent="better learning." lead="Study advice and school news from the teachers and staff of Everest Academy Centre." crumbs={[{ label: "Blog" }]} />

      <section className="container-x pb-20 sm:pb-28">
        {lead ? (
          <>
            <Reveal>
              <Link href={`/blog/${lead.slug}`} className="group grid overflow-hidden rounded-3xl border border-line bg-white shadow-card transition hover:shadow-lift lg:grid-cols-[1.15fr_1fr]">
                <div className="relative aspect-[16/10] overflow-hidden lg:aspect-auto lg:min-h-[24rem]">
                  {lead.coverImage && <Image src={lead.coverImage} alt="" fill priority sizes="(min-width:1024px) 55vw, 100vw" unoptimized={lead.coverImage.startsWith("/media/")} className="object-cover transition duration-700 group-hover:scale-[1.03]" />}
                </div>
                <div className="flex flex-col justify-center p-7 sm:p-10">
                  <p className="text-sm text-muted">
                    <span className="mr-2 rounded-full bg-gold-500/20 px-2.5 py-1 text-[0.72rem] font-bold uppercase tracking-wider text-navy-900">Latest</span>
                    {postDate(lead.publishedAt)} · {readingMinutes(lead.body)} min read
                  </p>
                  <h2 className="mt-4 text-[2rem] font-semibold leading-[1.12] tracking-[-0.03em] text-navy-900 sm:text-[2.4rem]">{lead.title}</h2>
                  {lead.excerpt && <p className="mt-4 text-[1.02rem] leading-relaxed text-muted">{lead.excerpt}</p>}
                  <span className="mt-6 inline-flex items-center gap-1.5 font-semibold text-navy-900">
                    Read the article <ArrowUpRight className="size-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </Reveal>

            {rest.length > 0 && (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((p, i) => (
                  <Reveal key={p.id} delay={0.06 * (i % 3)}>
                    <Link href={`/blog/${p.slug}`} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lift">
                      <div className="relative aspect-[16/10] overflow-hidden bg-ice">
                        {p.coverImage && <Image src={p.coverImage} alt="" fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" unoptimized={p.coverImage.startsWith("/media/")} className="object-cover transition duration-700 group-hover:scale-[1.04]" />}
                      </div>
                      <div className="flex flex-1 flex-col p-6">
                        <p className="text-[0.8rem] text-muted">
                          {postDate(p.publishedAt)} · {readingMinutes(p.body)} min read
                        </p>
                        <h2 className="mt-2.5 text-xl font-semibold leading-snug tracking-tight text-navy-900">{p.title}</h2>
                        {p.excerpt && <p className="mt-2.5 line-clamp-3 text-[0.95rem] leading-relaxed text-muted">{p.excerpt}</p>}
                        <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-sky-600">
                          Read more <ArrowUpRight className="size-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="rounded-3xl border border-dashed border-line bg-white p-12 text-center text-muted">New articles are on the way. Please check back soon.</p>
        )}
      </section>

      <CtaBand />
    </>
  );
}
