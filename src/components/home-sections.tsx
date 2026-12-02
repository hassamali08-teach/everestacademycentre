"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";

const fits = ["your life.", "your job.", "your time zone.", "your goals.", "your pace."];

/** Section headline whose last words rotate, with a hand-drawn underline that redraws each time. */
export function WhyHeading() {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((v) => (v + 1) % fits.length), 2400);
    return () => clearInterval(t);
  }, [reduce]);

  return (
    <div className="mx-auto max-w-4xl text-center">
      <p className="eyebrow justify-center">Why Everest</p>
      <h2 className="h-display mt-4 text-navy-900" aria-label="A school that fits around your life.">
        <span aria-hidden>A school that fits around </span>
        <span aria-hidden className="relative inline-grid overflow-hidden pb-[0.16em] align-bottom">
          {fits.map((w) => (
            <span key={w} className="accent invisible col-start-1 row-start-1">
              {w}
            </span>
          ))}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={fits[i]}
              initial={{ y: "70%", opacity: 0, filter: "blur(8px)" }}
              animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
              exit={{ y: "-70%", opacity: 0, filter: "blur(8px)" }}
              transition={{ duration: 0.55, ease: [0.21, 0.6, 0.22, 1] }}
              className="accent col-start-1 row-start-1"
            >
              {fits[i]}
            </motion.span>
          </AnimatePresence>
          <svg viewBox="0 0 300 18" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[0.14em] w-full overflow-visible">
            <motion.path key={i} d="M3 12 C 50 2, 95 16, 150 8 S 250 3, 297 11" fill="none" stroke="#d9a441" strokeWidth="5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, delay: 0.25, ease: "easeOut" }} />
          </svg>
        </span>
      </h2>
      <p className="lead mx-auto mt-5 max-w-xl">Start anytime, learn from anywhere, and get guided by dedicated teachers every step of the way.</p>
    </div>
  );
}

type Grade = { key: string; label: string; blurb: string; count: number; image: string };

/** Photo cards for each grade with a large italic numeral; they fan in one after another. */
export function GradeCards({ grades }: { grades: Grade[] }) {
  return (
    <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5">
      {grades.map((g, i) => (
        <motion.div
          key={g.key}
          className="w-[72%] shrink-0 snap-center sm:w-auto"
          initial={{ opacity: 0, y: 40, rotate: i % 2 ? 2 : -2 }}
          whileInView={{ opacity: 1, y: 0, rotate: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, delay: i * 0.09, ease: [0.21, 0.6, 0.22, 1] }}
        >
          <Link href={`/courses#${g.key === "esl" ? "esl" : `grade-${g.key}`}`} className="group relative block aspect-[3/4] overflow-hidden rounded-3xl bg-navy-900 text-white shadow-card transition duration-500 hover:-translate-y-2 hover:shadow-lift">
            <Image src={g.image} alt="" fill sizes="(min-width:1024px) 230px, (min-width:640px) 33vw, 72vw" className="object-cover transition duration-[1400ms] group-hover:scale-110" />
            <span className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/45 to-transparent" />
            <span className="absolute inset-x-5 bottom-5">
              <span className="num block text-6xl leading-none">{g.key === "esl" ? "ESL" : g.key}</span>
              <span className="mt-2 block font-semibold">{g.label}</span>
              <span className="mt-1 block text-[0.82rem] leading-snug text-white/70">{g.blurb}</span>
              <span className="mt-3 inline-flex items-center gap-1.5 text-[0.82rem] font-semibold text-gold-400">
                {g.count} courses <ArrowRight className="size-3.5 transition group-hover:translate-x-1" />
              </span>
            </span>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}

/** Slow ticker of subject names under the hero. */
export function SubjectTicker({ subjects }: { subjects: string[] }) {
  return (
    <div className="border-y border-line bg-white py-4">
      <div className="mask-fade-x flex overflow-hidden">
        <ul className="flex shrink-0 animate-marquee items-center gap-10 pr-10 text-sm text-muted" style={{ animationDuration: "60s" }}>
          {[...subjects, ...subjects].map((s, i) => (
            <li key={i} aria-hidden={i >= subjects.length} className="flex items-center gap-10 whitespace-nowrap">
              {s} <span className="size-1 rounded-full bg-gold-500" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
