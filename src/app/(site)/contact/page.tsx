import type { Metadata } from "next";
import Image from "next/image";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Chip, ToastChip } from "@/components/illustrations";
import { Reveal } from "@/components/reveal";
import { ContactForm } from "@/components/site-forms";
import { PageHero } from "@/components/ui";
import { site } from "@/lib/site";
import { submitInquiry } from "../actions";

export const metadata: Metadata = { title: "Contact", description: "Contact Everest Academy Centre about admissions, courses, fees or technical support." };

const topics = ["General Inquiry", "Admissions & Enrollment", "Courses & Programs", "Fees & Payments", "Technical Support", "Other"];

export default function Contact() {
  const ways = [
    { icon: Phone, label: "Call us", value: site.phone, href: site.phoneHref },
    { icon: Mail, label: "Email us", value: site.email, href: `mailto:${site.email}` },
    { icon: MapPin, label: "Where we are", value: site.location },
    { icon: Clock, label: "Reply time", value: "Within 1–2 business days" },
  ];
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Questions about admissions,"
        accent="courses or payments?"
        lead="Use the form to reach our team. Select the topic that best matches your inquiry, and we’ll get back to you within 1–2 business days."
        crumbs={[{ label: "Contact" }]}
      />
      <section className="container-x -mt-6 grid gap-6 pb-24 sm:-mt-12 lg:grid-cols-[1.25fr_0.75fr]">
        <Reveal>
          <div className="rounded-3xl border border-line bg-white p-6 shadow-chip sm:p-10">
            <h2 className="text-2xl font-semibold tracking-tight text-navy-900">Send us a message</h2>
            <p className="mb-7 mt-1.5 text-muted">Fields marked * are required.</p>
            <ContactForm action={submitInquiry} topics={topics} />
          </div>
        </Reveal>
        <div className="space-y-4">
          <Reveal delay={0.08} className="relative">
            <div className="relative aspect-[5/4] overflow-hidden rounded-3xl shadow-lift">
              <Image src="/images/home-study.webp" alt="A student studying at home" fill sizes="(min-width:1024px) 35vw, 100vw" className="object-cover" />
            </div>
            <Chip className="-bottom-4 left-5" delay={0.4}>
              <ToastChip title="Message received" sub="We reply in 1–2 business days" tone="blue" />
            </Chip>
          </Reveal>
          <ul className="grid gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-1">
            {ways.map((w, i) => {
              const body = (
                <>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy-900 text-white">
                    <w.icon className="size-4" />
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="block text-[0.8rem] text-muted">{w.label}</span>
                    <span className="mt-0.5 block break-words font-semibold text-navy-900">{w.value}</span>
                  </span>
                </>
              );
              return (
                <Reveal key={w.label} delay={0.1 + i * 0.05}>
                  <li>
                    {w.href ? (
                      <a href={w.href} className="flex items-center gap-4 rounded-3xl border border-line bg-white p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-chip">
                        {body}
                      </a>
                    ) : (
                      <div className="flex items-center gap-4 rounded-3xl border border-line bg-white p-4">{body}</div>
                    )}
                  </li>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
