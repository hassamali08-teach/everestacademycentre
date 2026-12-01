import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { PrintButton } from "./print-button";

type SchoolInfo = { name: string; address: string | null; phone: string | null; email: string | null };

/** A white A4 page on screen that prints cleanly: the toolbar disappears on paper. */
export function Sheet({ back, backLabel = "Back", landscape = false, bare = false, children }: { back: string; backLabel?: string; landscape?: boolean; bare?: boolean; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-sand px-3 py-6 print:bg-white print:p-0">
      <div className={`mx-auto mb-5 flex items-center justify-between gap-3 print:hidden ${landscape ? "max-w-[297mm]" : "max-w-[210mm]"}`}>
        <Link href={back} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-navy-900">
          <ArrowLeft className="size-4" /> {backLabel}
        </Link>
        <PrintButton />
      </div>
      <div className={`sheet mx-auto w-full text-[13px] leading-relaxed text-ink ${landscape ? "page-landscape max-w-[297mm]" : "max-w-[210mm]"} ${bare ? "" : "rounded-2xl border border-line bg-white p-6 shadow-card sm:p-[14mm] print:rounded-none print:border-0 print:p-0 print:shadow-none"}`}>{children}</div>
    </div>
  );
}

export function Letterhead({ school, title, number }: { school: SchoolInfo; title: string; number?: string }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-navy-900 pb-5">
      <div className="flex items-center gap-3.5">
        {/everest/i.test(school.name) && <Image src="/brand/logo.png" alt="" width={56} height={56} />}
        <div>
          <p className="text-xl font-semibold tracking-tight text-navy-900">{school.name}</p>
          <p className="max-w-xs text-xs text-muted">{[school.address, school.phone, school.email].filter(Boolean).join(" · ")}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-2xl font-semibold uppercase tracking-[0.12em] text-navy-900">{title}</p>
        {number && <p className="font-mono text-sm text-muted">No. {number}</p>}
      </div>
    </header>
  );
}

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted">{k}</dt>
          <dd className="font-medium text-navy-900">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export const Signature = ({ label }: { label: string }) => (
  <div className="w-52">
    <div className="h-12 border-b border-navy-900/60" />
    <p className="mt-1.5 text-xs text-muted">{label}</p>
  </div>
);
