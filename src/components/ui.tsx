import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { type Course, money } from "@/lib/courses";
import { ChecklistChip, Chip } from "./illustrations";
import { Reveal } from "./reveal";

/** Sans headline with an optional serif-italic tail, e.g. "Online courses. <i>At your pace.</i>" */
export function Title({ text, accent }: { text: string; accent?: string }) {
  return (
    <>
      {text}
      {accent && (
        <>
          {" "}
          <span className="accent">{accent}</span>
        </>
      )}
    </>
  );
}

type HeroProps = {
  eyebrow: string;
  title: string;
  accent?: string;
  lead?: string;
  image?: string;
  crumbs?: { label: string; href?: string }[];
  /** Short checklist shown on a card overlapping the photo. */
  points?: string[];
  pointsTitle?: string;
  children?: ReactNode;
};

/** Light page hero: text on the left, photo with a floating checklist card on the right. */
export function PageHero({ eyebrow, title, accent, lead, image, crumbs = [], points, pointsTitle = "At a glance", children }: HeroProps) {
  return (
    <section className="relative -mt-[74px] overflow-hidden bg-sand pt-[74px]">
      <div className="dotgrid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_65%)]" aria-hidden />
      <div className={`container-x relative grid gap-12 pb-16 pt-12 sm:pb-24 sm:pt-16 ${image ? "lg:grid-cols-[1.05fr_0.95fr] lg:items-center" : ""}`}>
        <div className={image ? "" : "max-w-3xl"}>
          <Reveal y={10}>
            <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-[0.8rem] text-muted">
              <Link href="/" className="transition hover:text-navy-900">
                Home
              </Link>
              {crumbs.map((c) => (
                <span key={c.label} className="flex items-center gap-1.5">
                  <ChevronRight className="size-3.5" />
                  {c.href ? (
                    <Link href={c.href} className="transition hover:text-navy-900">
                      {c.label}
                    </Link>
                  ) : (
                    <span className="font-medium text-navy-900">{c.label}</span>
                  )}
                </span>
              ))}
            </nav>
            <p className="eyebrow">{eyebrow}</p>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="h-display mt-4 text-navy-900">
              <Title text={title} accent={accent} />
            </h1>
          </Reveal>
          {lead && (
            <Reveal delay={0.16}>
              <p className="lead mt-5 max-w-xl">{lead}</p>
            </Reveal>
          )}
          {children && (
            <Reveal delay={0.24}>
              <div className="mt-8 flex flex-wrap gap-3">{children}</div>
            </Reveal>
          )}
        </div>

        {image && (
          <Reveal delay={0.15} className="relative mx-auto w-full max-w-[520px] lg:mr-0">
            <div className="relative aspect-[5/4] overflow-hidden rounded-[1.75rem] shadow-lift">
              <Image src={image} alt="" fill priority sizes="(min-width:1024px) 520px, 100vw" className="object-cover" />
            </div>
            {points && (
              <Chip className="-bottom-8 -left-4 hidden sm:block lg:-left-12" delay={0.5}>
                <ChecklistChip title={pointsTitle} points={points} />
              </Chip>
            )}
          </Reveal>
        )}
      </div>
    </section>
  );
}

export function SectionHead({ eyebrow, title, accent, lead, center, light, children }: { eyebrow: string; title: string; accent?: string; lead?: string; center?: boolean; light?: boolean; children?: ReactNode }) {
  return (
    <Reveal className={`${center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"} ${light ? "on-dark" : ""}`}>
      <p className={`eyebrow ${light ? "!text-gold-400" : ""} ${center ? "justify-center" : ""}`}>{eyebrow}</p>
      <h2 className={`h-section mt-3 ${light ? "text-white" : "text-navy-900"}`}>
        <Title text={title} accent={accent} />
      </h2>
      {lead && <p className={`lead mt-4 ${light ? "!text-white/65" : ""}`}>{lead}</p>}
      {children}
    </Reveal>
  );
}

export function CourseCard({ course, priority }: { course: Course; priority?: boolean }) {
  return (
    <Link href={`/courses/${course.slug}`} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white p-2 transition duration-500 hover:-translate-y-1.5 hover:shadow-chip">
      <div className="relative aspect-[16/11] overflow-hidden rounded-2xl">
        <Image src={course.image} alt="" fill priority={priority} sizes="(min-width:1280px) 290px, (min-width:640px) 45vw, 92vw" className="object-cover transition duration-[1200ms] ease-out group-hover:scale-110" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[0.7rem] font-semibold text-navy-900 backdrop-blur">{course.grade}</span>
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        <p className="flex items-center justify-between gap-2 text-[0.75rem]">
          <span className="font-bold tracking-wide text-sky-600">{course.code}</span>
          <span className="truncate text-muted">{course.courseType.replace(" Preparation", "")}</span>
        </p>
        <h3 className="mt-1.5 text-[1.08rem] font-semibold leading-snug tracking-tight text-navy-900">{course.title}</h3>
        <p className="mt-1 truncate text-[0.8rem] text-muted">{course.discipline}</p>
        <div className="mt-auto flex items-center justify-between pt-5">
          <p className="text-sm text-muted">
            <span className="text-lg font-semibold text-navy-900">{money(course.price)}</span> / credit
          </p>
          <span className="grid size-9 place-items-center rounded-full bg-ice text-navy-900 transition duration-500 group-hover:bg-navy-900 group-hover:text-white">
            <ArrowRight className="size-4 transition duration-500 group-hover:-rotate-45" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export type Feature = { icon: LucideIcon; title: string; text: string };

/** Numbered feature cards, the way the reference site lists what you get. */
export function FeatureCards({ items, numbered = true, columns = 1 }: { items: Feature[]; numbered?: boolean; columns?: 1 | 2 | 3 }) {
  const grid = columns === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : columns === 2 ? "sm:grid-cols-2" : "";
  return (
    <ul className={`grid gap-3.5 ${grid}`}>
      {items.map((f, i) => (
        <Reveal key={f.title} delay={Math.min(i, 5) * 0.06}>
          <li className="flex h-full gap-4 rounded-3xl border border-line bg-white p-5 transition duration-500 hover:-translate-y-0.5 hover:shadow-chip sm:p-6">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-navy-900 text-white">
              <f.icon className="size-[18px]" />
            </span>
            <div>
              <h3 className="flex items-baseline gap-2 font-semibold tracking-tight text-navy-900">
                {numbered && <span className="num text-lg text-gold-500">{String(i + 1).padStart(2, "0")}</span>}
                {f.title}
              </h3>
              <p className="mt-1.5 text-[0.95rem] leading-relaxed text-muted">{f.text}</p>
            </div>
          </li>
        </Reveal>
      ))}
    </ul>
  );
}

/** Two-column block: sticky heading and photo on the left, content on the right. */
export function SplitSection({ eyebrow, title, accent, lead, image, badge, children, tone = "white" }: { eyebrow: string; title: string; accent?: string; lead?: string; image?: string; badge?: ReactNode; children: ReactNode; tone?: "white" | "sand" | "cream" }) {
  const bg = { white: "bg-white", sand: "bg-sand", cream: "bg-cream" }[tone];
  return (
    <section className={`${bg} py-20 sm:py-28`}>
      <div className="container-x grid gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHead eyebrow={eyebrow} title={title} accent={accent} lead={lead} />
          {image && (
            <Reveal delay={0.12}>
              <div className="relative mt-9 aspect-[16/10] overflow-hidden rounded-3xl shadow-lift">
                <Image src={image} alt="" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
                {badge && <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-white/95 px-4 py-3 text-sm font-medium text-navy-900 backdrop-blur">{badge}</div>}
              </div>
            </Reveal>
          )}
        </div>
        <div>{children}</div>
      </div>
    </section>
  );
}

export function CtaBand() {
  return (
    <section className="container-x py-20 sm:py-24">
      <Reveal>
        <div className="on-dark relative overflow-hidden rounded-[2rem] bg-navy-900 text-white">
          <Image src="/images/graduates.webp" alt="" fill sizes="100vw" className="object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-900/90 to-navy-900/30" />
          <div className="relative flex flex-wrap items-end justify-between gap-8 px-7 py-14 sm:px-14 sm:py-20">
            <div>
              <h2 className="h-section max-w-xl text-white">
                Your Ontario diploma is closer <span className="accent">than you think.</span>
              </h2>
              <p className="mt-4 max-w-lg text-white/70">Enrol today, learn at your own pace, and finish a credit in as little as four weeks with a certified Ontario teacher beside you.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className="btn bg-white text-navy-900 hover:-translate-y-0.5 hover:shadow-lift">
                Register now <ArrowRight className="size-4" />
              </Link>
              <Link href="/courses" className="btn-ghost-light">
                Browse courses
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
