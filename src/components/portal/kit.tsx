import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function PageTitle({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[2rem] font-semibold leading-tight tracking-[-0.03em] text-navy-900">{title}</h1>
        {sub && <p className="mt-1.5 max-w-2xl text-[0.95rem] text-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Stat({ icon: Icon, label, value, hint, href, tone = "navy" }: { icon: LucideIcon; label: string; value: ReactNode; hint?: string; href?: string; tone?: "navy" | "gold" | "sky" | "green" | "red" }) {
  const tones = {
    navy: "bg-navy-900 text-white",
    gold: "bg-gold-500/20 text-gold-500",
    sky: "bg-sky-100 text-sky-600",
    green: "bg-emerald-100 text-emerald-700",
    red: "bg-red-100 text-red-600",
  };
  const body = (
    <div className="p-card group h-full p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-chip">
      <div className="flex items-center justify-between">
        <span className={`grid size-10 place-items-center rounded-full ${tones[tone]}`}>
          <Icon className="size-[18px]" />
        </span>
        {href && <span className="text-xs font-medium text-muted opacity-0 transition group-hover:opacity-100">Open</span>}
      </div>
      <p className="mt-5 text-[2rem] font-semibold leading-none tracking-[-0.03em] text-navy-900">{value}</p>
      <p className="mt-2 text-sm font-medium text-ink/80">{label}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-muted">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function Card({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`p-card overflow-hidden ${className}`}>
      {title && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <h2 className="font-semibold tracking-tight text-navy-900">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

const badgeTones: Record<string, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-800",
  PAID: "bg-emerald-100 text-emerald-800",
  PRESENT: "bg-emerald-100 text-emerald-800",
  CLOSED: "bg-slate-100 text-slate-600",
  PENDING: "bg-amber-100 text-amber-800",
  PARTIAL: "bg-amber-100 text-amber-800",
  NEW: "bg-amber-100 text-amber-800",
  LATE: "bg-amber-100 text-amber-800",
  IN_PROGRESS: "bg-sky-100 text-sky-800",
  UNPAID: "bg-red-100 text-red-700",
  ABSENT: "bg-red-100 text-red-700",
  INACTIVE: "bg-slate-100 text-slate-600",
  CANCELLED: "bg-slate-100 text-slate-600",
  GRADUATED: "bg-sky-100 text-sky-800",
  TRANSFERRED: "bg-slate-100 text-slate-600",
};

export function Badge({ value, label }: { value: string; label?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[0.72rem] font-semibold ${badgeTones[value] ?? "bg-sky-100 text-navy-800"}`}>
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {label ?? value[0] + value.slice(1).replaceAll("_", " ").toLowerCase()}
    </span>
  );
}

export function Empty({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="dotgrid px-6 py-14 text-center">
      <p className="text-lg font-semibold tracking-tight text-navy-900">{title}</p>
      {hint && <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">{hint}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function Field({ label, name, hint, children }: { label: string; name?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block" htmlFor={name}>
      <span className="p-label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto">{children}</div>;
}

export const fmtDate = (d: Date | null | undefined) =>
  d ? new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(d) : "—";

export const fmtMoney = (n: number | string | { toString(): string }) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(Number(n));
