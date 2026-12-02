"use client";

import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { ArrowRight, Check, FileText, Globe2, GraduationCap, Timer, UserRound, type LucideIcon } from "lucide-react";
import { useState } from "react";

export type EnrollmentOption = { id: string; title: string; short: string; intro: string; points: string[]; reqTitle: string; reqs: string[]; docs: string[] };

const icons: Record<string, LucideIcon> = { "part-time": Timer, "full-time": GraduationCap, mature: UserRound, international: Globe2 };

/** Four enrollment options as tabs: pick one and its requirements and documents slide in. */
export function EnrollmentTabs({ options }: { options: EnrollmentOption[] }) {
  const [active, setActive] = useState(options[0].id);
  const o = options.find((x) => x.id === active)!;
  const Icon = icons[o.id] ?? GraduationCap;

  return (
    <div>
      <LayoutGroup id="enrollment">
        <div role="tablist" aria-label="Enrollment options" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {options.map((x) => {
            const I = icons[x.id] ?? GraduationCap;
            const on = x.id === active;
            return (
              <button
                key={x.id}
                id={x.id}
                role="tab"
                aria-selected={on}
                onClick={() => setActive(x.id)}
                className={`relative scroll-mt-32 overflow-hidden rounded-3xl border p-5 text-left transition-colors duration-300 ${on ? "border-navy-900 text-white" : "border-line bg-white text-navy-900 hover:border-navy-900/30"}`}
              >
                {on && <motion.span layoutId="enrollment-active" className="absolute inset-0 bg-navy-900" transition={{ type: "spring", stiffness: 320, damping: 30 }} />}
                <span className={`relative grid size-11 place-items-center rounded-full transition-colors duration-300 ${on ? "bg-gold-500 text-navy-950" : "bg-ice text-navy-900"}`}>
                  <I className="size-5" />
                </span>
                <span className="relative mt-5 block text-lg font-semibold tracking-tight">{x.title}</span>
                <span className={`relative mt-1 block text-[0.85rem] leading-snug transition-colors duration-300 ${on ? "text-white/70" : "text-muted"}`}>{x.short}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={o.id} role="tabpanel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35, ease: [0.21, 0.6, 0.22, 1] }} className="mt-4 overflow-hidden rounded-3xl border border-line bg-white lg:grid lg:grid-cols-[1fr_1.15fr]">
          <div className="p-7 sm:p-10">
            <span className="grid size-12 place-items-center rounded-full bg-navy-900 text-white">
              <Icon className="size-5" />
            </span>
            <h2 className="mt-6 text-3xl font-semibold tracking-tight text-navy-900">{o.title}</h2>
            <p className="mt-3 text-lg leading-relaxed text-muted">{o.intro}</p>
            {o.points.length > 0 && (
              <ul className="mt-5 space-y-3">
                {o.points.map((p) => (
                  <li key={p} className="flex gap-3 text-ink/85">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-sky-100 text-sky-600">
                      <Check className="size-3" />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            )}
            <Link href="/contact" className="btn-primary mt-8">
              Contact admissions <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="grid content-start gap-4 bg-cream p-7 sm:p-10">
            <div className="rounded-2xl border border-line bg-white p-5">
              <h3 className="text-sm font-semibold text-sky-600">{o.reqTitle}</h3>
              <ul className="mt-3 space-y-2.5">
                {o.reqs.map((r) => (
                  <li key={r} className="flex gap-3 text-[0.95rem] text-ink/85">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold-500" /> {r}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-line bg-white p-5">
              <h3 className="text-sm font-semibold text-sky-600">Documents needed</h3>
              <ul className="mt-3 space-y-2.5">
                {o.docs.map((d) => (
                  <li key={d} className="flex gap-3 text-[0.95rem] text-ink/85">
                    <FileText className="mt-0.5 size-4 shrink-0 text-navy-900" /> {d}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
