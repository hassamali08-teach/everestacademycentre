import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, Compass, Eye, Globe2, HeartHandshake, Laptop, Sparkles } from "lucide-react";
import { Counter } from "@/components/fx";
import { Chip, ToastChip } from "@/components/illustrations";
import { Reveal } from "@/components/reveal";
import { CtaBand, FeatureCards, PageHero, SectionHead, SplitSection } from "@/components/ui";
import { courses } from "@/lib/courses";

export const metadata: Metadata = {
  title: "Our School",
  description: "Everest Academy Centre (Victoria Group Canada) is a Ministry-inspected private high school offering OSSD courses for Grades 9–12, with Online and Classroom learning options.",
};

const approach = [
  { icon: BookOpenCheck, title: "The Ontario curriculum, followed closely", text: "We follow the Ontario Ministry of Education’s curriculum and policy guidelines in every aspect of our teaching, planning, and administration." },
  { icon: Laptop, title: "Academically strong, technologically advanced", text: "Our learning environment enables students to successfully earn the credits required for the Ontario Secondary School Diploma." },
  { icon: Sparkles, title: "Ready for what comes next", text: "We prepare students with the essential knowledge, practical skills, and confidence they need to thrive in higher education, their careers, and life." },
  { icon: HeartHandshake, title: "Learning at your pace, with a teacher beside you", text: "Courses use an asynchronous learning model with synchronous support, so students learn at their own pace while receiving real-time guidance from qualified teachers." },
  { icon: Globe2, title: "Balanced, multicultural education", text: "True education balances intellectual development with emotional well-being, enabling students to thrive in today’s multilingual and multicultural world." },
];

export default function OurSchool() {
  return (
    <>
      <PageHero
        eyebrow="Our school"
        title="A flexible, student-centred path"
        accent="to the Ontario diploma."
        lead="Everest Academy Centre (Victoria Group Canada) is a Ministry-inspected private high school offering Ontario Secondary School Diploma courses for Grades 9–12, with Online and Classroom learning options."
        image="/images/students-library.webp"
        crumbs={[{ label: "Our School" }]}
        pointsTitle="Everest at a glance"
        points={["Ministry-inspected private school", "OSSD credit courses, Grades 9–12", "Certified Ontario teachers", "Online and Classroom learning"]}
      >
        <Link href="/courses" className="btn-primary">
          Browse courses <ArrowRight className="size-4" />
        </Link>
        <Link href="/faculty-and-staff" className="btn-ghost">
          Meet our teachers
        </Link>
      </PageHero>

      {/* About */}
      <section className="container-x grid gap-14 py-20 sm:py-28 lg:grid-cols-[1fr_1fr] lg:items-center">
        <Reveal className="relative order-2 lg:order-1">
          <div className="grid grid-cols-5 gap-4">
            <div className="relative col-span-3 aspect-[4/5] overflow-hidden rounded-3xl shadow-lift">
              <Image src="/images/friends.webp" alt="Students together outside school" fill sizes="(min-width:1024px) 30vw, 60vw" className="object-cover" />
            </div>
            <div className="col-span-2 flex flex-col gap-4 pt-10">
              <div className="relative aspect-square overflow-hidden rounded-3xl shadow-card">
                <Image src="/images/student-focus.webp" alt="" fill sizes="20vw" className="object-cover" />
              </div>
              <div className="rounded-3xl bg-navy-900 p-5 text-white">
                <p className="text-4xl font-semibold tracking-tight">
                  <Counter to={courses.length} />
                </p>
                <p className="mt-1 text-sm text-white/65">OSSD credit courses across Grades 9–12 and ESL</p>
              </div>
            </div>
          </div>
          <Chip className="-left-3 bottom-10 hidden sm:block" delay={0.4}>
            <ToastChip title="OSSD credit earned" sub="Recognized worldwide" tone="gold" />
          </Chip>
        </Reveal>
        <div className="order-1 lg:order-2">
          <SectionHead eyebrow="About Everest Academy Centre (Victoria Group Canada)" title="Academic excellence, personal growth," accent="global readiness." />
          <Reveal delay={0.1}>
            <div className="prose-body mt-6 text-[1.05rem]">
              <p>We are dedicated to providing a flexible, student-centered learning experience that supports academic excellence, personal growth, and global readiness.</p>
              <p>
                At Everest Academy Centre (Victoria Group Canada), we are committed to building a strong academic and emotional foundation that empowers students to pursue their post-secondary goals with confidence. Our courses encourage curiosity, critical
                thinking, and cross-cultural understanding, preparing students not only for academic success but also for meaningful, balanced, and fulfilling lives.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Mission & vision */}
      <section className="relative overflow-hidden bg-navy-950 py-20 text-white sm:py-28">
        <div className="absolute -left-40 top-0 size-[36rem] rounded-full bg-navy-700/50 blur-[120px]" aria-hidden />
        <div className="container-x relative">
          <SectionHead
            light
            eyebrow="Mission & vision"
            title="Why we exist,"
            accent="and where we are going."
            lead="Completing secondary education is a stepping stone toward admission into a student’s desired post-secondary institution. We provide a supportive and enriching environment where every student can reach their academic aspirations."
          />
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {[
              { icon: Compass, title: "Our Mission", text: "We aim to provide quality education, nurturing skills and values that empower students to excel academically, professionally, and personally worldwide." },
              { icon: Eye, title: "Our Vision", text: "To inspire lifelong learning, foster global perspectives, and guide every student toward achieving their highest potential in a changing world." },
            ].map((m, i) => (
              <Reveal key={m.title} delay={i * 0.1}>
                <div className="group relative h-full overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05] p-8 transition duration-500 hover:border-gold-400/40 sm:p-10">
                  <span className="num pointer-events-none absolute -right-2 -top-8 text-[10rem] leading-none text-white/[0.05] transition duration-700 group-hover:text-gold-400/15">{i + 1}</span>
                  <span className="grid size-12 place-items-center rounded-full bg-gold-500 text-navy-950">
                    <m.icon className="size-5" />
                  </span>
                  <h3 className="mt-7 text-2xl font-semibold tracking-tight">{m.title}</h3>
                  <p className="mt-3 text-lg leading-relaxed text-white/70">{m.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <SplitSection
        tone="cream"
        eyebrow="How we teach"
        title="Building strong foundations,"
        accent="one credit at a time."
        lead="Earning the OSSD is a key milestone in a student’s educational journey, and we are dedicated to helping them achieve it with confidence."
        image="/images/tutor.webp"
        badge="Asynchronous lessons with synchronous teacher support"
      >
        <FeatureCards items={approach} />
      </SplitSection>
      <CtaBand />
    </>
  );
}
