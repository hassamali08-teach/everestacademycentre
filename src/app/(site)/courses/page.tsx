import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { CourseExplorer } from "@/components/course-explorer";
import { Reveal } from "@/components/reveal";
import { CourseCard, CtaBand, PageHero, SectionHead } from "@/components/ui";
import { courses, fees, money } from "@/lib/courses";

export const metadata: Metadata = { title: "Courses", description: "Browse Ontario OSSD credit courses for Grades 9–12 and ESL at Everest Academy Centre." };

export default function CoursesPage() {
  return (
    <>
      <PageHero
        eyebrow="Course catalogue"
        title="Ontario credit courses"
        accent="for every pathway."
        lead={`${courses.length} OSSD courses across Grades 9–12 and ESL. Each is self-paced, taught by a certified teacher and worth one credit.`}
        crumbs={[{ label: "Courses" }]}
      />
      <section className="container-x -mt-6 pb-16 sm:-mt-12 sm:pb-20">
        <Suspense
          fallback={
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {courses.slice(0, 12).map((c) => (
                <CourseCard key={c.code} course={c} />
              ))}
            </div>
          }
        >
          <CourseExplorer courses={courses} />
        </Suspense>
      </section>

      <section className="bg-sand py-20">
        <div className="container-x grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <SectionHead eyebrow="Registration & admission fees" title="Fees" accent="at a glance." lead="Course tuition is listed on each course. These are the registration and admission fees." />
            <Reveal delay={0.1}>
              <Link href="/register" className="btn-primary mt-7">
                Apply online <ArrowRight className="size-4" />
              </Link>
            </Reveal>
          </div>
          <ul className="space-y-3">
            {fees.map((f, i) => (
              <Reveal key={f.id} delay={i * 0.07}>
                <li className="flex items-center justify-between gap-5 rounded-3xl border border-line bg-white p-6 transition duration-300 hover:shadow-chip">
                  <span className="font-medium text-ink">{f.name}</span>
                  <span className="shrink-0 text-3xl font-semibold tracking-tight text-navy-900">{money(f.price)}</span>
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
