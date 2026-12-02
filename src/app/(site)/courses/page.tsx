import type { Metadata } from "next";
import { Reveal } from "@/components/reveal";
import { CourseCard, CtaBand, PageHero } from "@/components/ui";
import { byGrade, courses, grades } from "@/lib/courses";

export const metadata: Metadata = { title: "Courses", description: "The course catalogue of Everest Academy Centre (Victoria Group Canada): Ontario high school courses for Grades 9, 10, 11 and 12, and ESL." };

const anchor = (key: string) => (key === "esl" ? "esl" : `grade-${key}`);

/** An information-only catalogue: course names and images, grouped by grade. Nothing here can be bought or clicked through. */
export default function CoursesPage() {
  return (
    <>
      <PageHero
        eyebrow="Course catalogue"
        title="High school courses"
        accent="for every pathway."
        lead={`${courses.length} courses across Grades 9–12 and ESL, with Online and Classroom learning options. For course selection and schedules, please contact our admissions team.`}
        crumbs={[{ label: "Courses" }]}
      >
        {grades.map((g) => (
          <a key={g.key} href={`#${anchor(g.key)}`} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-navy-900 transition hover:border-navy-900/40">
            {g.label}
          </a>
        ))}
      </PageHero>

      {grades.map((g, i) => {
        const list = byGrade(g.key);
        return (
          <section key={g.key} id={anchor(g.key)} className={`scroll-mt-24 py-14 sm:py-20 ${i % 2 ? "bg-white" : ""}`}>
            <div className="container-x">
              <Reveal>
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
                  <h2 className="h-section text-navy-900">
                    {g.key === "esl" ? "English as a" : "Grade"} <span className="accent">{g.key === "esl" ? "Second Language." : `${g.key}.`}</span>
                  </h2>
                  <p className="text-sm text-muted">
                    {list.length} course{list.length === 1 ? "" : "s"}
                  </p>
                </div>
              </Reveal>
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {list.map((c, n) => (
                  <Reveal key={c.code} delay={(n % 4) * 0.05}>
                    <CourseCard course={c} priority={i === 0 && n < 4} />
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        );
      })}
      <CtaBand />
    </>
  );
}
