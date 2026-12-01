import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

/** Centered card used by the forgot-password and reset-password pages. */
export function AuthCard({ eyebrow, title, accent, lead, children }: { eyebrow: string; title: string; accent?: string; lead?: string; children: ReactNode }) {
  return (
    <div className="relative grid min-h-dvh place-items-center bg-sand px-5 py-10">
      <div className="dotgrid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_65%)]" aria-hidden />
      <div className="relative w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2.5">
          <Image src="/brand/logo.png" alt="" width={44} height={44} />
          <span className="text-lg font-semibold tracking-tight text-navy-900">Everest Academy Centre</span>
        </Link>
        <div className="rounded-3xl border border-line bg-white p-7 shadow-chip sm:p-9">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-3 text-[1.9rem] font-semibold leading-tight tracking-[-0.03em] text-navy-900">
            {title} {accent && <span className="accent">{accent}</span>}
          </h1>
          {lead && <p className="mt-2 text-[0.95rem] text-muted">{lead}</p>}
          <div className="mt-6">{children}</div>
        </div>
        <Link href="/login" className="mt-6 flex items-center justify-center gap-1.5 text-sm font-medium text-muted hover:text-navy-900">
          <ArrowLeft className="size-4" /> Back to sign in
        </Link>
      </div>
    </div>
  );
}
