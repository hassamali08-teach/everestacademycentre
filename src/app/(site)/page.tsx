import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, GraduationCap, Laptop, PlayCircle } from "lucide-react";
import { Counter } from "@/components/fx";
import { FaqList } from "@/components/faq-list";
import { GradeCards, SubjectTicker, WhyHeading } from "@/components/home-sections";
import { ActivityFeed, Chip, HubDiagram, OrbitDiagram, PortalPreview, ProgressChip, ToastChip } from "@/components/illustrations";
import { Reveal } from "@/components/reveal";
import { CourseCard, CtaBand, FeatureCards, SectionHead, SplitSection } from "@/components/ui";
import { byGrade, courses, featured, grades } from "@/lib/courses";

const steps = [
  { icon: Laptop, title: "Getting started", text: "Once registered, you receive 24/7 access to your courses for up to four months. Login details arrive by email and work on any device." },
  { icon: PlayCircle, title: "Lessons & learning", text: "Pre-recorded video lessons with teacher narration, interactive quizzes and practice checks. Pause, review and revisit whenever you need." },
  { icon: BadgeCheck, title: "Evaluations", text: "Submit assignments and unit evaluations online. Teachers return feedback and grades through the platform to keep you improving." },
];

const gradeImages: Record<string, string> = { "9": "/courses/ENL1W.webp", "10": "/courses/MPM2D.webp", "11": "/courses/SCH3U.webp", "12": "/courses/ENG4U.webp", esl: "/courses/ESLBO.webp" };

export default function Home() {
  const subjects = [...new Set(courses.map((c) => c.discipline))];
  const gradeData = grades.map((g) => ({ key: g.key, label: g.label, blurb: g.blurb, count: byGrade(g.key).length, image: gradeImages[g.key] }));

  return (
    <>
      {/* ───────── Hero ───────── */}
      <section className="relative -mt-[74px] overflow-hidden bg-sand pt-[74px]">
        <div className="dotgrid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_60%)]" aria-hidden />
        <div className="absolute -right-40 top-10 size-[34rem] rounded-full bg-sky-100 blur-3xl" aria-hidden />
        <div className="container-x relative grid gap-14 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1fr_1fr] lg:items-center lg:pb-28">
          <div>
            <Reveal y={12}>
              <Link href="/admissions" className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3.5 text-[0.8rem] text-ink/80 shadow-card transition hover:border-navy-900/30">
                <span className="rounded-full bg-gold-500 px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-navy-950">OSSD</span>
                Ontario private school, listed on the Ministry website <ArrowRight className="size-3.5" />
              </Link>
            </Reveal>
            <Reveal delay={0.08}>
              <h1 className="h-display mt-6 text-navy-900 lg:!text-[4.2rem]">
                Earn your Ontario diploma, <span className="accent">at the pace of your life.</span>
              </h1>
            </Reveal>
            <Reveal delay={0.16}>
              <p className="lead mt-6 max-w-lg">
                Everest Academy Centre is an accredited online high school. Earn OSSD credits through flexible, fully supported courses and complete a course in as little as four weeks.
              </p>
            </Reveal>
            <Reveal delay={0.24}>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/courses" className="btn-primary !px-7 !py-3.5">
                  Browse {courses.length} courses <ArrowRight className="size-4" />
                </Link>
                <Link href="/admissions" className="btn-ghost !px-7 !py-3.5">
                  How admissions work
                </Link>
              </div>
            </Reveal>
            <Reveal delay={0.32}>
              <div className="mt-9 flex items-center gap-4">
                <div className="flex -space-x-3">
                  {["taylor-cavers", "illia-chuiko", "jennifer-faubert"].map((p) => (
                    <span key={p} className="relative size-10 overflow-hidden rounded-full border-2 border-sand bg-sky-100">
                      <Image src={`/people/${p}.webp`} alt="" fill sizes="40px" className="object-cover" />
                    </span>
                  ))}
                </div>
                <p className="text-sm leading-snug text-muted">
                  <span className="font-semibold text-navy-900">Taught by certified teachers</span>
                  <br />
                  Courses from $600 per credit, billed in CAD
                </p>
              </div>
            </Reveal>
          </div>

          {/* Photo collage with interface chips */}
          <Reveal delay={0.2} className="relative mx-auto w-full max-w-[540px] pb-10 lg:mr-0">
            <div className="relative ml-auto aspect-[4/5] w-[78%] overflow-hidden rounded-[2rem] shadow-lift">
              <video className="size-full object-cover" autoPlay muted loop playsInline preload="metadata" poster="/video/hero-poster.webp">
                <source src="/video/hero.webm" type="video/webm" />
                <source src="/video/hero.mp4" type="video/mp4" />
              </video>
            </div>
            <div className="absolute bottom-0 left-0 aspect-[4/3] w-[46%] overflow-hidden rounded-3xl border-4 border-sand shadow-lift">
              <Image src="/images/friends.webp" alt="Students together outside school" fill priority sizes="250px" className="object-cover" />
            </div>
            <Chip className="left-0 top-8" delay={0.5}>
              <ProgressChip code="MHF4U" title="Advanced Functions" grade="Grade 12" percent={62} />
            </Chip>
            <Chip className="-right-2 top-[42%] sm:-right-6" delay={0.75} drift={6}>
              <ToastChip title="Assignment graded" sub="Feedback sent" />
            </Chip>
            <Chip className="bottom-6 right-3 !border-navy-800 !bg-navy-900" delay={1}>
              <div className="flex items-center gap-3 px-4 py-3 text-white">
                <GraduationCap className="size-5 text-gold-400" />
                <span className="leading-tight">
                  <span className="block text-lg font-semibold">{courses.length} courses</span>
                  <span className="block text-[0.7rem] text-white/60">Grades 9–12 and ESL</span>
                </span>
              </div>
            </Chip>
          </Reveal>
        </div>
      </section>
      <SubjectTicker subjects={subjects} />

      {/* ───────── Everything in one place ───────── */}
      <section className="container-x py-20 sm:py-28">
        <Reveal>
          <WhyHeading />
        </Reveal>
        <div className="mt-14 grid gap-4 lg:grid-cols-3">
          <Reveal className="lg:col-span-2">
            <article className="h-full overflow-hidden rounded-3xl border border-line bg-white">
              <div className="border-b border-line bg-cream px-4 py-6 sm:px-8">
                <HubDiagram />
              </div>
              <div className="p-6 sm:p-8">
                <h3 className="text-lg font-semibold tracking-tight text-navy-900">Credits that count</h3>
                <p className="mt-2 max-w-xl leading-relaxed text-muted">We follow the Ontario curriculum, and every credit you earn counts toward your OSSD.</p>
              </div>
            </article>
          </Reveal>
          <Reveal delay={0.08}>
            <article className="h-full overflow-hidden rounded-3xl border border-line bg-white">
              <div className="border-b border-line bg-cream p-5">
                <ActivityFeed />
              </div>
              <div className="p-6 sm:p-8">
                <h3 className="text-lg font-semibold tracking-tight text-navy-900">Real teachers, real feedback</h3>
                <p className="mt-2 leading-relaxed text-muted">Asynchronous lessons with synchronous support: guidance, feedback and grades from certified Ontario teachers.</p>
              </div>
            </article>
          </Reveal>
          <Reveal>
            <article className="h-full overflow-hidden rounded-3xl border border-line bg-white">
              <div className="border-b border-line bg-cream py-6">
                <OrbitDiagram labels={["ENG4U", "MHF4U", "SCH4U", "SBI4U", "SPH4U", "MCV4U", "ICS4U", "ESL"]} />
              </div>
              <div className="p-6 sm:p-8">
                <h3 className="text-lg font-semibold tracking-tight text-navy-900">Learn from anywhere</h3>
                <p className="mt-2 leading-relaxed text-muted">International students can earn a Canadian diploma fully online, without a study permit.</p>
              </div>
            </article>
          </Reveal>
          <Reveal delay={0.08} className="lg:col-span-2">
            <article className="on-dark relative flex h-full min-h-[24rem] flex-col justify-between overflow-hidden rounded-3xl bg-navy-900 text-white">
              <video className="absolute inset-0 size-full object-cover opacity-45" autoPlay muted loop playsInline preload="none" poster="/images/study-group.webp">
                <source src="/video/class.mp4" type="video/mp4" />
              </video>
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/50 to-navy-950/20" />
              <div className="relative flex flex-wrap items-start justify-between gap-4 p-7 sm:p-9">
                <h3 className="max-w-sm text-3xl font-semibold leading-tight tracking-tight">
                  Finish a credit fast. <span className="accent">Or take your time.</span>
                </h3>
                <Link href="/courses" className="btn bg-white !py-2.5 text-navy-900 hover:shadow-lift">
                  See courses <ArrowRight className="size-4" />
                </Link>
              </div>
              <dl className="relative grid grid-cols-2 gap-px border-t border-white/15 bg-white/15 sm:grid-cols-4">
                {[
                  { to: 4, suffix: " wks", label: "Fast-track per course" },
                  { to: 6, suffix: " mo", label: "Regular pace, at most" },
                  { to: courses.length, suffix: "", label: "OSSD credit courses" },
                  { to: 24, suffix: "/7", label: "Access on any device" },
                ].map((s) => (
                  <div key={s.label} className="bg-navy-950/70 p-5 backdrop-blur">
                    <dd className="text-3xl font-semibold tracking-tight">
                      <Counter to={s.to} suffix={s.suffix} />
                    </dd>
                    <dt className="mt-1 text-[0.8rem] text-white/60">{s.label}</dt>
                  </div>
                ))}
              </dl>
            </article>
          </Reveal>
        </div>
      </section>

      {/* ───────── Portal ───────── */}
      <section className="relative overflow-hidden bg-navy-950 py-20 text-white sm:py-28">
        <div className="absolute left-1/2 top-0 h-[36rem] w-[60rem] -translate-x-1/2 rounded-full bg-navy-700/50 blur-[120px]" aria-hidden />
        <div className="container-x relative">
          <SectionHead center light eyebrow="Your school portal" title="Courses, grades and fees," accent="in one login." lead="Students, parents and teachers each get their own view: courses, timetable, results and invoices in one place." />
          <Reveal delay={0.15}>
            <div className="mt-14 rounded-[2rem] bg-sand p-5 pb-12 pt-10 sm:p-12 sm:pb-16">
              <PortalPreview />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ───────── Grades ───────── */}
      <section className="container-x py-20 sm:py-28">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <SectionHead eyebrow="Find your grade" title="Every credit, from Grade 9" accent="to graduation." />
          <Reveal>
            <Link href="/courses" className="group inline-flex items-center gap-2 text-sm font-semibold text-navy-900">
              Browse all courses <ArrowRight className="size-4 transition group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
        <GradeCards grades={gradeData} />
      </section>

      {/* ───────── Featured ───────── */}
      <section className="bg-white py-20 sm:py-28">
        <div className="container-x">
          <SectionHead eyebrow="Featured courses" title="The courses students" accent="ask for most." lead="Our most popular OSSD courses, selected to build strong foundations for university and college success." />
          <div className="-mx-5 mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-6 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
            {featured.map((c, i) => (
              <Reveal key={c.code} delay={(i % 4) * 0.06} className="w-[78%] shrink-0 snap-center sm:w-auto">
                <CourseCard course={c} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── International ───────── */}
      <section className="px-3 sm:px-5">
        <Reveal>
          <div className="on-dark relative mx-auto max-w-[1400px] overflow-hidden rounded-[2rem] bg-navy-900 text-white">
            <Image src="/images/students-library.webp" alt="A group of students in a library" fill sizes="100vw" className="object-cover object-[50%_30%]" />
            <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/75 to-navy-950/10" />
            <div className="relative grid gap-10 px-7 py-16 sm:px-14 sm:py-24 lg:grid-cols-2">
              <div>
                <p className="eyebrow !text-gold-400">International students</p>
                <h2 className="h-section mt-3 text-white">
                  Canada’s online <span className="accent">international school.</span>
                </h2>
                <p className="mt-5 max-w-md text-lg leading-relaxed text-white/70">
                  Earn your Ontario Secondary School Diploma from anywhere in the world. Our flexible online programs provide the knowledge, skills and support students need to prepare for university and beyond.
                </p>
                <Link href="/enrollment-options" className="btn mt-8 bg-white text-navy-900 hover:shadow-lift">
                  See enrollment options <ArrowRight className="size-4" />
                </Link>
              </div>
              <ul className="space-y-3 self-end lg:justify-self-end">
                {["Take Canadian high school courses fully online, without a study permit.", "Earn credits toward the Ontario Secondary School Diploma.", "Graduate with a Canadian diploma recognized by universities globally."].map((t) => (
                  <li key={t} className="flex max-w-sm gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 text-[0.95rem] backdrop-blur">
                    <BadgeCheck className="mt-0.5 size-5 shrink-0 text-gold-400" /> {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ───────── How it works ───────── */}
      <SplitSection
        tone="cream"
        eyebrow="How it works"
        title="Self-paced, accredited,"
        accent="and entirely online."
        lead="Our programs follow the Ontario curriculum and are recognized by universities and colleges in Canada and abroad."
        image="/images/home-study.webp"
        badge={
          <span className="flex items-center gap-2">
            <span className="size-2 animate-pulse rounded-full bg-emerald-500" /> Learning from home, on your own schedule
          </span>
        }
      >
        <FeatureCards items={steps} />
        <Reveal delay={0.2}>
          <Link href="/admissions" className="group mt-6 inline-flex items-center gap-2 text-sm font-semibold text-navy-900">
            Read the admissions guide <ArrowRight className="size-4 transition group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </SplitSection>

      {/* ───────── FAQ ───────── */}
      <section className="bg-white py-20 sm:py-28">
        <div className="container-x grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHead eyebrow="Questions" title="Answers before" accent="you enrol." lead="The things students and parents ask us most often." />
            <Reveal delay={0.1}>
              <Link href="/faq" className="btn-ghost mt-7">
                Read all FAQs
              </Link>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <FaqList limit={6} />
          </Reveal>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
