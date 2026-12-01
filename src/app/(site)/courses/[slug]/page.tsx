import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, ChevronRight, Clock, FileCheck2, GraduationCap, Layers, ListChecks, MessageSquareText, Monitor, PlayCircle } from "lucide-react";
import { Chip, ToastChip } from "@/components/illustrations";
import { Reveal } from "@/components/reveal";
import { CourseOrderForm } from "@/components/site-forms";
import { CourseCard, FeatureCards, SectionHead } from "@/components/ui";
import { courses, getCourse, money } from "@/lib/courses";
import { orderCourse } from "../../actions";

export function generateStaticParams() {
  return courses.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = getCourse(slug);
  if (!c) return {};
  return { title: `${c.code} ${c.title} (${c.grade})`, description: c.description[0]?.slice(0, 160) };
}

const learn = [
  { icon: PlayCircle, title: "Video lessons", text: "Pre-recorded video lessons with teacher narration." },
  { icon: ListChecks, title: "Quizzes and practice", text: "Interactive quizzes and practice checks." },
  { icon: FileCheck2, title: "Online evaluations", text: "Assignments and unit evaluations submitted online." },
  { icon: MessageSquareText, title: "Teacher feedback", text: "Feedback and grades from your teacher." },
];

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const { slug } = await params;
  const c = getCourse(slug);
  if (!c) notFound();

  const related = courses.filter((x) => x.code !== c.code && (x.discipline === c.discipline || x.gradeKey === c.gradeKey)).slice(0, 4);
  const facts = [
    { icon: GraduationCap, label: "Grade", value: c.grade },
    { icon: Layers, label: "Course type", value: c.courseType },
    { icon: BookOpen, label: "Discipline", value: c.discipline },
    { icon: ListChecks, label: "Prerequisite", value: c.prerequisite ?? "None" },
    { icon: Clock, label: "Pace", value: "About 4 weeks fast-track, up to 6 months" },
    { icon: Monitor, label: "Delivery", value: "100% online, 24/7 access" },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative -mt-[74px] overflow-hidden bg-sand pt-[74px]">
        <div className="dotgrid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_65%)]" aria-hidden />
        <div className="container-x relative grid gap-12 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <Reveal y={10}>
              <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-[0.8rem] text-muted">
                <Link href="/" className="hover:text-navy-900">
                  Home
                </Link>
                <ChevronRight className="size-3.5" />
                <Link href="/courses" className="hover:text-navy-900">
                  Courses
                </Link>
                <ChevronRight className="size-3.5" />
                <span className="font-medium text-navy-900">{c.code}</span>
              </nav>
              <p className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-navy-900 px-3 py-1 text-[0.78rem] font-bold tracking-wide text-white">{c.code}</span>
                <span className="rounded-full border border-line bg-white px-3 py-1 text-[0.78rem] font-medium text-navy-900">{c.grade}</span>
                <span className="rounded-full border border-line bg-white px-3 py-1 text-[0.78rem] font-medium text-navy-900">{c.courseType}</span>
              </p>
            </Reveal>
            <Reveal delay={0.08}>
              <h1 className="h-display mt-5 text-navy-900">{c.title}</h1>
            </Reveal>
            <Reveal delay={0.16}>
              <p className="lead mt-5 max-w-xl">
                {c.courseType} course in {c.discipline}, worth 1 OSSD credit.
              </p>
            </Reveal>
            <Reveal delay={0.24}>
              <div className="mt-8 flex flex-wrap items-center gap-5">
                <a href="#enrol" className="btn-primary !px-7 !py-3.5">
                  Enrol in {c.code} <ArrowRight className="size-4" />
                </a>
                <p className="leading-tight">
                  <span className="block text-3xl font-semibold tracking-tight text-navy-900">{money(c.price)}</span>
                  <span className="text-sm text-muted">CAD per credit</span>
                </p>
              </div>
            </Reveal>
          </div>
          <Reveal delay={0.15} className="relative mx-auto w-full max-w-[520px] lg:mr-0">
            <div className="relative aspect-[5/4] overflow-hidden rounded-[1.75rem] shadow-lift">
              <Image src={c.image} alt="" fill priority sizes="(min-width:1024px) 520px, 100vw" className="object-cover" />
            </div>
            <Chip className="-bottom-5 -left-3 sm:-left-8" delay={0.5}>
              <ToastChip title="1 OSSD credit" sub="Counts toward your diploma" tone="gold" />
            </Chip>
            <Chip className="-right-3 top-8 hidden sm:block" delay={0.7}>
              <ToastChip title="Start anytime" sub="24/7 access, any device" tone="blue" icon={<Clock className="size-4" />} />
            </Chip>
          </Reveal>
        </div>
      </section>

      <section className="container-x grid gap-12 py-20 lg:grid-cols-[1.45fr_1fr]">
        <div>
          <SectionHead eyebrow="About this course" title="What you will" accent="study." />
          <Reveal delay={0.08}>
            <div className="prose-body mt-6 text-[1.05rem]">
              {c.description.map((p) => (
                <p key={p.slice(0, 40)}>{p}</p>
              ))}
            </div>
          </Reveal>
          <h2 className="mb-5 mt-10 text-2xl font-semibold tracking-tight text-navy-900">How you will learn</h2>
          <FeatureCards items={learn} columns={2} numbered={false} />
        </div>

        <Reveal delay={0.1} className="lg:sticky lg:top-28 lg:self-start">
          <aside className="rounded-3xl border border-line bg-white p-2 shadow-chip">
            <div className="rounded-2xl bg-navy-900 p-6 text-white">
              <p className="text-sm text-white/65">Tuition per credit</p>
              <p className="mt-1 text-5xl font-semibold tracking-tight">
                {money(c.price)} <span className="text-base font-normal text-white/60">CAD</span>
              </p>
            </div>
            <dl className="divide-y divide-line px-4">
              {facts.map((f) => (
                <div key={f.label} className="flex gap-3.5 py-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ice text-navy-900">
                    <f.icon className="size-4" />
                  </span>
                  <div>
                    <dt className="text-[0.78rem] text-muted">{f.label}</dt>
                    <dd className="font-medium text-navy-900">{f.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
            <div className="p-4 pt-2">
              <a href="#enrol" className="btn-primary w-full">
                Enrol and pay online <ArrowRight className="size-4" />
              </a>
              <Link href="/contact" className="mt-3 block text-center text-sm font-medium text-sky-600 hover:underline">
                Ask a question about this course
              </Link>
            </div>
          </aside>
        </Reveal>
      </section>

      <section id="enrol" className="scroll-mt-28 bg-sand py-20">
        <div className="container-x grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div>
            <SectionHead eyebrow="Enrol online" title={`Buy ${c.code}`} accent="in two minutes." />
            <ol className="mt-7 space-y-4 text-[0.98rem] text-ink/85">
              {["Tell us who the student is.", "Pay the tuition online by card or PayPal. You also get the invoice by email.", "Our admissions office confirms your place and emails your course access."].map((step, i) => (
                <li key={step} className="flex gap-3.5">
                  <span className="num grid size-8 shrink-0 place-items-center rounded-full bg-navy-900 text-sm text-gold-400">{i + 1}</span>
                  <span className="pt-1">{step}</span>
                </li>
              ))}
            </ol>
            <p className="mt-7 text-sm text-muted">
              Taking several courses or a full-time program?{" "}
              <Link href="/register" className="font-semibold text-sky-600 hover:underline">
                Use the full application form
              </Link>
              .
            </p>
          </div>
          <div className="rounded-3xl border border-line bg-white p-6 shadow-chip sm:p-9">
            <CourseOrderForm action={orderCourse} slug={c.slug} code={c.code} price={`${money(c.price)} CAD`} />
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="bg-white py-20">
          <div className="container-x">
            <SectionHead eyebrow="Keep exploring" title="Related" accent="courses." />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((r) => (
                <CourseCard key={r.code} course={r} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
