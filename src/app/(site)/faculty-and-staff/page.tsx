import type { Metadata } from "next";
import Image from "next/image";
import { CalendarCheck, Mail, MessagesSquare, PenLine, Quote, Scale, Video } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { CtaBand, FeatureCards, PageHero, SectionHead } from "@/components/ui";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Faculty and Staff", description: "Meet the principal and teachers of Everest Academy Centre (Victoria Group Canada)." };

const teachers = [
  { name: "Taylor Cavers", role: "Senior Mathematics and Science Teacher", creds: "B.Sc., B.Mus., M.Sc., Ph.D. in Particle Physics (ABD)", img: "/people/taylor-cavers.webp", tags: ["Mathematics", "Science"] },
  { name: "Illia Chuiko", role: "Math and Science", creds: "Kharkiv National Karazin University (Science)", img: "/people/illia-chuiko.webp", tags: ["Mathematics", "Science"] },
  { name: "Jennifer Faubert", role: "English, Grades 9–12", creds: "BA English Language and Literature, TESOL", img: "/people/jennifer-faubert.webp", tags: ["English", "ESL"] },
];

const how = [
  { icon: Video, title: "Structured delivery", text: "OSSD courses are delivered through Online and Classroom learning with teacher support, ensuring purposeful instruction and clear guidance toward each student’s learning goals." },
  { icon: MessagesSquare, title: "Open communication", text: "We prioritize open communication with students and parents through virtual conferences, feedback sessions, and regular updates." },
  { icon: PenLine, title: "Your own academic voice", text: "Our educators help students develop their unique academic voice in writing and presentations, emphasizing integrity, originality, and respect for the ideas of others." },
  { icon: Scale, title: "Fairness, respect, encouragement", text: "Teachers uphold professionalism and integrity while creating a learning environment built on fairness, respect, and encouragement." },
];

export default function Faculty() {
  return (
    <>
      <PageHero
        eyebrow="Faculty & staff"
        title="Teachers who act as mentors"
        accent="and role models."
        lead="Our educators are dedicated to fostering academic excellence and personal growth in every student."
        image="/images/tutor.webp"
        crumbs={[{ label: "Faculty and Staff" }]}
        pointsTitle="How our teachers work"
        points={["Guidance and feedback on every unit", "Virtual conferences with parents", "Regular progress updates"]}
      />

      {/* Teachers */}
      <section className="container-x py-20 sm:py-28">
        <SectionHead center eyebrow="Our teachers" title="Meet our" accent="experienced teachers." lead="Our faculty combines expertise and passion, supporting students on their academic journey toward success in Canadian and international universities." />
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {teachers.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.1}>
              <article className="group h-full rounded-3xl border border-line bg-white p-2 transition duration-500 hover:-translate-y-1.5 hover:shadow-chip">
                <div className="relative aspect-[4/4.3] overflow-hidden rounded-2xl bg-sky-100">
                  <Image src={t.img} alt={t.name} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
                  <div className="absolute inset-x-3 bottom-3 flex flex-wrap gap-1.5">
                    {t.tags.map((tag) => (
                      <span key={tag} className="rounded-full bg-white/95 px-2.5 py-1 text-[0.72rem] font-semibold text-navy-900 backdrop-blur">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="px-4 pb-5 pt-5">
                  <h3 className="text-xl font-semibold tracking-tight text-navy-900">{t.name}</h3>
                  <p className="mt-1 text-sm font-medium text-sky-600">{t.role}</p>
                  <p className="mt-3 text-[0.95rem] leading-relaxed text-muted">{t.creds}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Principal */}
      <section className="bg-sand py-20 sm:py-28">
        <div className="container-x grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <Reveal>
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl shadow-lift">
              <Image src="/images/reading.webp" alt="" fill sizes="(min-width:1024px) 35vw, 100vw" className="object-cover" />
              <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white/95 p-4 backdrop-blur">
                <p className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                  <CalendarCheck className="size-4 text-gold-500" /> Welcome to our growing community
                </p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <figure className="rounded-3xl border border-line bg-white p-8 sm:p-12">
              <Quote className="size-9 text-gold-500" />
              <p className="eyebrow mt-5">Meet our Principal</p>
              <blockquote className="mt-4 text-2xl font-semibold leading-snug tracking-tight text-navy-900 sm:text-[1.9rem]">
                Welcome to Everest Academy Centre (Victoria Group Canada), a place where learning goes beyond textbooks <span className="accent">to shape future leaders, innovators, and thinkers.</span>
              </blockquote>
              <div className="prose-body mt-6">
                <p>
                  At Everest, we believe that every student has unique strengths and ambitions, and it’s our mission to provide the guidance, flexibility, and support needed to help them reach their full potential. As Principal, I am deeply
                  committed to ensuring that each learner feels seen, supported, and inspired, both academically and personally.
                </p>
                <p>We are excited to have you join our growing community and look forward to celebrating your achievements ahead.</p>
              </div>
              <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
                <span className="font-semibold text-navy-900">Principal, Everest Academy Centre (Victoria Group Canada)</span>
                <a href={`mailto:${site.email}`} className="btn-ghost">
                  <Mail className="size-4" /> Email the Principal
                </a>
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      <section className="container-x py-20 sm:py-28">
        <SectionHead eyebrow="How we teach" title="Purposeful instruction," accent="clear guidance." />
        <div className="mt-10">
          <FeatureCards items={how} columns={2} />
        </div>
      </section>
      <CtaBand />
    </>
  );
}
