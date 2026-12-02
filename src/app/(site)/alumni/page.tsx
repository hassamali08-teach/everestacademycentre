import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Atom, Briefcase, Cpu, Landmark, UsersRound } from "lucide-react";
import { Chip, ToastChip } from "@/components/illustrations";
import { Reveal } from "@/components/reveal";
import { CtaBand, PageHero, SectionHead } from "@/components/ui";

export const metadata: Metadata = { title: "Alumni", description: "Everest Academy Centre (Victoria Group Canada) supports students in pursuing post-secondary studies at universities and colleges worldwide." };

const areas = [
  { icon: Atom, label: "Science" },
  { icon: Cpu, label: "Technology" },
  { icon: Briefcase, label: "Management" },
  { icon: Landmark, label: "Humanities" },
  { icon: UsersRound, label: "Social Sciences" },
];

const path = [
  { step: "Grades 9–10", text: "Build the foundation with de-streamed, academic and open courses." },
  { step: "Grade 11", text: "University and college preparation begins." },
  { step: "Grade 12", text: "The credits universities look at first." },
  { step: "OSSD", text: "Graduate with the Ontario Secondary School Diploma." },
  { step: "Post-secondary", text: "Universities and colleges in Canada and worldwide." },
];

export default function Alumni() {
  return (
    <>
      <PageHero
        eyebrow="Alumni"
        title="Prepared for universities"
        accent="and colleges worldwide."
        lead="Through our virtual high school, we break geographical barriers and make quality Canadian education accessible to students around the world."
        image="/images/graduates.webp"
        crumbs={[{ label: "Alumni" }]}
        pointsTitle="Where it leads"
        points={["Ontario Secondary School Diploma", "Grades sent to OUAC and OCAS on request", "Recognized by universities globally"]}
      >
        <Link href="/courses#grade-12" className="btn-primary">
          See Grade 12 courses <ArrowRight className="size-4" />
        </Link>
      </PageHero>

      <section className="container-x grid gap-14 py-20 sm:py-28 lg:grid-cols-2 lg:items-center">
        <div>
          <SectionHead eyebrow="Our alumni network" title="Where an Everest education" accent="leads." />
          <Reveal delay={0.1}>
            <div className="prose-body mt-6 text-[1.05rem]">
              <p>We are proud to support students in pursuing post-secondary studies at universities and colleges worldwide. Our courses span diverse disciplines and range from Grade 9 to Grade 12.</p>
              <p>Our OSSD courses use an asynchronous learning model with synchronous support, giving students the flexibility to learn at their own pace while still engaging with qualified teachers for personalized guidance.</p>
            </div>
            <ul className="mt-2 flex flex-wrap gap-2.5">
              {areas.map((a) => (
                <li key={a.label} className="flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-4 text-sm font-medium text-navy-900 shadow-card">
                  <span className="grid size-7 place-items-center rounded-full bg-navy-900 text-white">
                    <a.icon className="size-3.5" />
                  </span>
                  {a.label}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
        <Reveal delay={0.1} className="relative">
          <div className="relative aspect-[5/4] overflow-hidden rounded-3xl shadow-lift">
            <Image src="/images/graduates.webp" alt="Graduates celebrating with diplomas" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <Chip className="-bottom-5 left-6" delay={0.4}>
            <ToastChip title="Report card sent" sub="To your university application" tone="blue" />
          </Chip>
        </Reveal>
      </section>

      {/* Pathway */}
      <section className="bg-sand py-20 sm:py-28">
        <div className="container-x">
          <SectionHead center eyebrow="The pathway" title="From first credit" accent="to graduation day." />
          <ol className="relative mt-14 grid gap-4 md:grid-cols-5">
            <span aria-hidden className="absolute left-6 right-6 top-6 hidden h-px bg-gradient-to-r from-sky-300 via-gold-500 to-navy-900 md:block" />
            {path.map((p, i) => (
              <Reveal key={p.step} delay={i * 0.08}>
                <li className="relative">
                  <span className="num relative grid size-12 place-items-center rounded-full border border-line bg-white text-2xl text-navy-900 shadow-card">{i + 1}</span>
                  <h3 className="mt-5 font-semibold tracking-tight text-navy-900">{p.step}</h3>
                  <p className="mt-1.5 text-[0.95rem] leading-relaxed text-muted">{p.text}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
