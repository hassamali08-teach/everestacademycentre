"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { Search, X } from "lucide-react";
import type { Course } from "@/lib/courses";
import { CourseCard } from "./ui";

const PAGE = 12;

const tabs = [
  { key: "all", label: "All" },
  { key: "9", label: "Grade 9" },
  { key: "10", label: "Grade 10" },
  { key: "11", label: "Grade 11" },
  { key: "12", label: "Grade 12" },
  { key: "esl", label: "ESL" },
];

export function CourseExplorer({ courses }: { courses: Course[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const requested = params.get("grade") ?? "all";
  const grade = tabs.some((t) => t.key === requested) ? requested : "all";
  const [q, setQ] = useState("");
  const [discipline, setDiscipline] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);

  const inGrade = useMemo(() => courses.filter((c) => grade === "all" || c.gradeKey === grade), [courses, grade]);
  const disciplines = useMemo(() => [...new Set(inGrade.map((c) => c.discipline))].sort(), [inGrade]);
  const activeDiscipline = discipline && disciplines.includes(discipline) ? discipline : null;

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return inGrade.filter(
      (c) =>
        (!activeDiscipline || c.discipline === activeDiscipline) &&
        (!needle || `${c.code} ${c.title} ${c.discipline} ${c.courseType}`.toLowerCase().includes(needle)),
    );
  }, [inGrade, activeDiscipline, q]);

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <LayoutGroup id="grade-tabs">
          <div className="flex flex-wrap gap-1 rounded-[1.6rem] border border-line bg-white p-1.5 shadow-card sm:rounded-full" role="tablist" aria-label="Filter by grade">
            {tabs.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={grade === t.key}
                onClick={() => {
                  setShown(PAGE);
                  router.replace(t.key === "all" ? "/courses" : `/courses?grade=${t.key}`, { scroll: false });
                }}
                className={`relative rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-300 sm:px-5 ${
                  grade === t.key ? "text-white" : "text-ink/70 hover:text-navy-900"
                }`}
              >
                {grade === t.key && (
                  <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-navy-900" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
                )}
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>
        </LayoutGroup>
        <label className="relative block lg:w-80">
          <span className="sr-only">Search courses</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setShown(PAGE);
            }}
            placeholder="Search by code or subject, e.g. MHF4U"
            className="w-full rounded-full border border-line bg-white py-3 pl-11 pr-10 text-sm shadow-card outline-none transition placeholder:text-muted/70 focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
          />
          {q && (
            <button type="button" aria-label="Clear search" onClick={() => setQ("")} className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full bg-ice text-muted hover:text-navy-900">
              <X className="size-3.5" />
            </button>
          )}
        </label>
      </div>

      <div className="mask-fade-x mt-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {[null, ...disciplines].map((d) => (
          <button
            key={d ?? "all"}
            onClick={() => {
              setDiscipline(d);
              setShown(PAGE);
            }}
            className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[0.8rem] font-medium transition ${
              activeDiscipline === d ? "border-gold-500 bg-gold-500/15 text-navy-900" : "border-line bg-white/70 text-muted hover:border-navy-900/30 hover:text-navy-900"
            }`}
          >
            {d ?? "All subjects"}
          </button>
        ))}
      </div>

      <p className="mt-6 text-sm text-muted" aria-live="polite">
        Showing <span className="font-semibold text-navy-900">{list.length}</span> {list.length === 1 ? "course" : "courses"}
      </p>

      {list.length ? (
        <motion.div layout className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {list.slice(0, shown).map((c, i) => (
              <motion.div
                key={c.code}
                layout
                initial={{ opacity: 0, scale: 0.92, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.45, delay: (i % PAGE) * 0.03, ease: [0.21, 0.6, 0.22, 1] }}
              >
                <CourseCard course={c} priority={i < 4} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : null}
      {list.length > shown && (
        <div className="mt-10 text-center">
          <button type="button" onClick={() => setShown((n) => n + PAGE)} className="btn-primary shine">
            Show more courses <span className="opacity-60">({list.length - shown} left)</span>
          </button>
        </div>
      )}
      {list.length ? null : (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card mt-5 p-12 text-center">
          <p className="font-display text-2xl text-navy-900">No courses match your search.</p>
          <p className="mt-2 text-muted">Try a course code such as ENG4U, or a subject such as Chemistry.</p>
          <button
            type="button"
            onClick={() => {
              setQ("");
              setDiscipline(null);
            }}
            className="btn-ghost mt-6"
          >
            Clear filters
          </button>
        </motion.div>
      )}
    </div>
  );
}
