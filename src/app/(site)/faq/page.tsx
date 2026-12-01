import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mail, Phone } from "lucide-react";
import { FaqList } from "@/components/faq-list";
import { Reveal } from "@/components/reveal";
import { CtaBand, PageHero } from "@/components/ui";
import { faqs } from "@/content/faq";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Answers about the OSSD, online learning, course length, exams, refunds and teacher support at Everest Academy Centre.",
};

export default function Faq() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a.join(" ") } })),
  };
  return (
    <>
      <PageHero
        eyebrow="FAQ"
        title="Frequently asked"
        accent="questions."
        lead="Everything students and parents ask about studying online with Everest Academy Centre."
        image="/images/library-study.webp"
        crumbs={[{ label: "FAQ" }]}
        pointsTitle="Quick answers"
        points={["Diploma: the OSSD", "A course takes 4 weeks to 6 months", "Certified Ontario teachers assigned", "Students outside Ontario welcome"]}
      />
      <section className="container-x grid gap-10 py-16 sm:py-24 lg:grid-cols-[1.35fr_0.65fr]">
        <Reveal>
          <FaqList />
        </Reveal>
        <Reveal delay={0.1} className="lg:sticky lg:top-28 lg:self-start">
          <aside className="on-dark overflow-hidden rounded-3xl bg-navy-900 p-7 text-white sm:p-8">
            <h2 className="text-2xl font-semibold tracking-tight">
              Still have <span className="accent">a question?</span>
            </h2>
            <p className="mt-3 text-white/70">Our office replies within 1–2 business days.</p>
            <Link href="/contact" className="btn mt-6 w-full bg-white text-navy-900 hover:shadow-lift">
              Send us a message <ArrowRight className="size-4" />
            </Link>
            <ul className="mt-6 space-y-3 border-t border-white/10 pt-6 text-sm text-white/75">
              <li>
                <a href={site.phoneHref} className="flex items-center gap-3 hover:text-white">
                  <Phone className="size-4 text-gold-400" /> {site.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${site.email}`} className="flex items-center gap-3 break-all hover:text-white">
                  <Mail className="size-4 shrink-0 text-gold-400" /> {site.email}
                </a>
              </li>
            </ul>
          </aside>
        </Reveal>
      </section>
      <CtaBand />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
