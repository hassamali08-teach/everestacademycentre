"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BookOpen, CalendarClock, Check, CircleCheck, CirclePlay, ClipboardCheck, FileText, GraduationCap, MessageSquare, Receipt, UserPlus, Users, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

/** Small white card that floats over a photo, the way the interface chips do in the hero. */
export function Chip({ children, className = "", delay = 0, drift = 8 }: { children: ReactNode; className?: string; delay?: number; drift?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={`absolute rounded-2xl border border-white/70 bg-white/95 shadow-chip backdrop-blur ${className}`}
      initial={{ opacity: 0, y: 18, scale: 0.94 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true }}
      transition={{ type: "spring", stiffness: 180, damping: 18, delay }}
    >
      <motion.div animate={reduce ? undefined : { y: [0, -drift, 0] }} transition={{ duration: 6 + delay * 2, repeat: Infinity, ease: "easeInOut" }}>
        {children}
      </motion.div>
    </motion.div>
  );
}

export function ProgressChip({ code, title, grade, percent }: { code: string; title: string; grade: string; percent: number }) {
  return (
    <div className="w-52 p-4">
      <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-gold-500">{grade} · OSSD</p>
      <p className="mt-1.5 text-sm font-semibold leading-snug text-navy-900">
        {code} · {title}
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sky-100">
        <motion.div className="h-full rounded-full bg-navy-900" initial={{ width: 0 }} whileInView={{ width: `${percent}%` }} viewport={{ once: true }} transition={{ duration: 1.4, delay: 0.6, ease: [0.21, 0.6, 0.22, 1] }} />
      </div>
      <p className="mt-1.5 text-[0.68rem] text-muted">{percent}% complete</p>
    </div>
  );
}

export function ToastChip({ title, sub, icon, tone = "green" }: { title: string; sub: string; icon?: ReactNode; tone?: "green" | "blue" | "gold" }) {
  const tones = { green: "bg-emerald-100 text-emerald-700", blue: "bg-sky-100 text-sky-600", gold: "bg-gold-500/20 text-gold-500" };
  return (
    <div className="flex items-center gap-3 py-2.5 pl-2.5 pr-4">
      <span className={`grid size-9 place-items-center rounded-full ${tones[tone]}`}>
        {icon ?? <CircleCheck className="size-4" />}
      </span>
      <span className="leading-tight">
        <span className="block text-[0.8rem] font-semibold text-navy-900">{title}</span>
        <span className="block text-[0.7rem] text-muted">{sub}</span>
      </span>
    </div>
  );
}

/** Checklist card that overlaps the photo in page heroes. */
export function ChecklistChip({ title, points }: { title: string; points: string[] }) {
  return (
    <div className="w-64 p-5">
      <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-gold-500">{title}</p>
      <ul className="mt-3 space-y-2">
        {points.map((p) => (
          <li key={p} className="flex gap-2 text-[0.8rem] leading-snug text-ink/85">
            <Check className="mt-0.5 size-3.5 shrink-0 text-sky-600" /> {p}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Courses, teachers, portal and records all flowing into the diploma. */
export function HubDiagram() {
  const nodes = [
    { icon: BookOpen, label: "Courses", y: 42 },
    { icon: Users, label: "Teachers", y: 104 },
    { icon: MessageSquare, label: "Feedback", y: 166 },
    { icon: ClipboardCheck, label: "Report cards", y: 228 },
  ];
  return (
    <div className="relative h-[270px] w-full">
      <svg viewBox="0 0 560 270" className="absolute inset-0 size-full" aria-hidden>
        {nodes.map((n) => (
          <path key={n.label} d={`M 150 ${n.y} C 230 ${n.y}, 230 135, 300 135`} fill="none" stroke="#9cc1e2" strokeWidth="1.5" className="flow-line" />
        ))}
        <path d="M 356 135 L 470 135" fill="none" stroke="#d9a441" strokeWidth="1.5" className="flow-line" />
      </svg>
      {nodes.map((n, i) => (
        <motion.div key={n.label} className="absolute left-[4%] flex items-center gap-3" style={{ top: n.y - 20 }} initial={{ opacity: 0, x: -14 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.15 * i, duration: 0.6 }}>
          <span className="grid size-10 place-items-center rounded-full border border-line bg-white text-navy-900 shadow-card">
            <n.icon className="size-4" />
          </span>
          <span className="text-sm text-muted">{n.label}</span>
        </motion.div>
      ))}
      <motion.div className="absolute left-[53.5%] top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl bg-navy-900 shadow-chip" initial={{ scale: 0.6, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.4 }}>
        <Image src="/brand/logo.png" alt="" width={40} height={40} />
      </motion.div>
      <motion.div className="absolute right-[4%] top-1/2 -translate-y-1/2 text-center" initial={{ opacity: 0, x: 14 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.7, duration: 0.6 }}>
        <span className="mx-auto grid size-12 place-items-center rounded-full border border-gold-500/40 bg-gold-500/15 text-gold-500 shadow-card">
          <GraduationCap className="size-5" />
        </span>
        <span className="mt-2 block text-sm font-medium text-navy-900">Your OSSD</span>
      </motion.div>
    </div>
  );
}

const feed = [
  { icon: FileText, title: "Feedback sent", sub: "SBI4U · Lab report", tone: "bg-sky-100 text-sky-600" },
  { icon: UserPlus, title: "New student enrolled", sub: "Grade 11 · English", tone: "bg-gold-500/20 text-gold-500" },
  { icon: CircleCheck, title: "Assignment graded", sub: "MHF4U · Unit 2", tone: "bg-emerald-100 text-emerald-700" },
  { icon: CalendarClock, title: "Final exam scheduled", sub: "ENG4U · Proctored", tone: "bg-sky-100 text-sky-600" },
  { icon: Receipt, title: "Invoice paid", sub: "Course fee · Receipt sent", tone: "bg-emerald-100 text-emerald-700" },
];

/** A short list that keeps cycling, to show the school running day to day. */
export function ActivityFeed() {
  const [start, setStart] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setStart((s) => (s + 1) % feed.length), 2200);
    return () => clearInterval(t);
  }, [reduce]);
  const visible = [0, 1, 2].map((i) => feed[(start + i) % feed.length]);
  return (
    <ul className="relative h-[216px] space-y-2.5 overflow-hidden" aria-hidden>
      <AnimatePresence mode="popLayout" initial={false}>
        {visible.map((f) => (
          <motion.li key={f.title} layout initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -26 }} transition={{ duration: 0.5, ease: [0.21, 0.6, 0.22, 1] }} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-card">
            <span className={`grid size-9 shrink-0 place-items-center rounded-full ${f.tone}`}>
              <f.icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-semibold text-navy-900">{f.title}</span>
              <span className="block truncate text-xs text-muted">{f.sub}</span>
            </span>
            <span className="text-[0.7rem] text-muted">now</span>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

/** Subject icons circling the school crest. */
export function OrbitDiagram({ labels }: { labels: string[] }) {
  const reduce = useReducedMotion();
  const rings = [
    { r: 62, items: labels.slice(0, 3), dur: 26 },
    { r: 112, items: labels.slice(3, 8), dur: 40 },
  ];
  return (
    <div className="relative mx-auto size-[260px]" aria-hidden>
      {rings.map((ring, ri) => (
        <div key={ri} className="absolute left-1/2 top-1/2 rounded-full border border-line" style={{ width: ring.r * 2, height: ring.r * 2, marginLeft: -ring.r, marginTop: -ring.r, animation: reduce ? undefined : `orbit ${ring.dur}s linear infinite ${ri ? "reverse" : ""}` }}>
          {ring.items.map((label, i) => {
            const a = (i / ring.items.length) * Math.PI * 2;
            return (
              <span key={label} className="absolute" style={{ left: ring.r + Math.cos(a) * ring.r, top: ring.r + Math.sin(a) * ring.r, transform: "translate(-50%,-50%)" }}>
                {/* The ring turns one way and each label turns back the other way, so the text stays upright. */}
                <span className="grid h-7 place-items-center rounded-full border border-line bg-white px-2 text-[0.62rem] font-bold tracking-wide text-navy-900 shadow-card" style={{ animation: reduce ? undefined : `orbit ${ring.dur}s linear infinite ${ri ? "" : "reverse"}` }}>
                  {label}
                </span>
              </span>
            );
          })}
        </div>
      ))}
      <span className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl bg-navy-900 shadow-chip">
        <Image src="/brand/logo.png" alt="" width={40} height={40} />
      </span>
    </div>
  );
}

/** Mock of the student portal inside a browser window. */
export function PortalPreview() {
  const units = [
    { label: "Unit 1 · Polynomial functions", state: "done" },
    { label: "Unit 2 · Rational functions", state: "done" },
    { label: "Unit 3 · Trigonometric functions", state: "now" },
    { label: "Unit 4 · Exponential & logarithmic", state: "todo" },
  ];
  return (
    <div className="relative mx-auto max-w-[620px]">
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
        <div className="flex items-center gap-2 border-b border-line bg-ice px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-red-400" />
          <span className="size-2.5 rounded-full bg-amber-400" />
          <span className="size-2.5 rounded-full bg-emerald-400" />
          <span className="ml-3 flex-1 truncate rounded-full bg-white px-3 py-1 text-[0.7rem] text-muted">everestacademycentre.com/portal/my/courses</span>
        </div>
        <div className="grid text-left sm:grid-cols-[9.5rem_1fr]">
          <div className="hidden border-r border-line bg-ice/60 p-3 sm:block">
            <p className="flex items-center gap-2 px-1 pb-3 text-xs font-semibold text-navy-900">
              <Image src="/brand/logo.png" alt="" width={22} height={22} /> Everest
            </p>
            {[
              [BookOpen, "My courses", true],
              [CalendarClock, "Timetable", false],
              [FileText, "Results", false],
              [Receipt, "Invoices", false],
            ].map(([Icon, label, on]) => {
              const I = Icon as LucideIcon;
              return (
                <p key={label as string} className={`mb-1 flex items-center gap-2 rounded-lg px-2 py-1.5 text-[0.72rem] ${on ? "bg-white font-semibold text-navy-900 shadow-card" : "text-muted"}`}>
                  <I className="size-3.5" /> {label as string}
                </p>
              );
            })}
          </div>
          <div className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em] text-gold-500">Grade 12 · OSSD credit</p>
                <p className="mt-1 text-sm font-semibold text-navy-900">MHF4U · Advanced Functions</p>
              </div>
              <span className="rounded-full bg-ice px-2 py-1 text-[0.62rem] font-semibold text-navy-900">110 hrs</span>
            </div>
            <div className="mt-3 flex items-center justify-between text-[0.65rem] text-muted">
              <span>Course progress</span>
              <span>58%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sky-100">
              <motion.div className="h-full rounded-full bg-navy-900" initial={{ width: 0 }} whileInView={{ width: "58%" }} viewport={{ once: true }} transition={{ duration: 1.4, delay: 0.3 }} />
            </div>
            <ul className="mt-3 space-y-1.5">
              {units.map((u, i) => (
                <motion.li key={u.label} initial={{ opacity: 0, x: 10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.4 + i * 0.12 }} className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[0.72rem] ${u.state === "now" ? "border-sky-300 bg-sky-100/60 font-semibold text-navy-900" : "border-line text-ink/75"}`}>
                  {u.state === "done" ? <CircleCheck className="size-3.5 text-emerald-600" /> : u.state === "now" ? <CirclePlay className="size-3.5 text-sky-600" /> : <span className="size-3.5 rounded-full border border-line" />}
                  {u.label}
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <Chip className="-bottom-5 -left-4 hidden sm:block" delay={0.9}>
        <ToastChip title="Assignment graded" sub="Feedback sent by your teacher" />
      </Chip>
      <Chip className="-right-5 -top-5 hidden sm:block" delay={1.1}>
        <div className="rounded-2xl bg-navy-900 px-4 py-3 text-white">
          <p className="text-[0.58rem] font-bold uppercase tracking-[0.16em] text-gold-400">One login</p>
          <p className="mt-0.5 text-xs font-semibold">Students · Parents · Teachers</p>
        </div>
      </Chip>
    </div>
  );
}
