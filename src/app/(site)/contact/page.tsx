import type { Metadata } from "next";
import Image from "next/image";
import { CalendarCheck, Mail, MapPin, Phone } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { PageHero } from "@/components/ui";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Contact", description: `Contact ${site.name} by phone or email. Visits are by appointment only.` };

export default function Contact() {
  const ways = [
    { icon: Phone, label: "Phone", value: site.phone, href: site.phoneHref },
    { icon: Mail, label: "Email", value: site.email, href: `mailto:${site.email}` },
    { icon: MapPin, label: "Address", value: site.address },
    { icon: CalendarCheck, label: "Visits", value: "Appointment Only" },
  ];
  return (
    <>
      <PageHero eyebrow="Contact" title="Speak with" accent="our team." lead="For admissions, programs, fees and all other inquiries, please call or email us." crumbs={[{ label: "Contact" }]} />
      <section id="details" className="container-x -mt-6 grid scroll-mt-28 gap-6 pb-24 sm:-mt-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <Reveal>
          <div className="rounded-3xl border border-line bg-white p-6 shadow-chip sm:p-10">
            <h2 className="text-2xl font-semibold tracking-tight text-navy-900">{site.name}</h2>
            <ul className="mt-7 grid gap-3">
              {ways.map((w) => {
                const body = (
                  <>
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-navy-900 text-white">
                      <w.icon className="size-[18px]" />
                    </span>
                    <span className="min-w-0 leading-snug">
                      <span className="block text-[0.8rem] text-muted">{w.label}</span>
                      <span className="mt-0.5 block break-words text-lg font-semibold text-navy-900">{w.value}</span>
                    </span>
                  </>
                );
                return (
                  <li key={w.label}>
                    {w.href ? (
                      <a href={w.href} className="flex items-center gap-4 rounded-3xl border border-line bg-cream p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-chip sm:p-5">
                        {body}
                      </a>
                    ) : (
                      <div className="flex items-center gap-4 rounded-3xl border border-line bg-cream p-4 sm:p-5">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="relative aspect-[5/4] overflow-hidden rounded-3xl shadow-lift">
            <Image src="/images/students-library.webp" alt="Students studying together" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
          </div>
        </Reveal>
      </section>
    </>
  );
}
