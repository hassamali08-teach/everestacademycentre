"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, CalendarCheck, CalendarClock, CalendarDays, CalendarOff, Mail, Newspaper, ShieldCheck, UserCheck, Video, Wallet, ClipboardCheck, CreditCard, ExternalLink, FileCheck2, FolderOpen, GraduationCap, Inbox, KeyRound, LayoutDashboard, Library, LogOut, Megaphone, Menu, NotebookPen, Receipt, Users, X, type LucideIcon } from "lucide-react";
import type { NavItem } from "@/lib/nav";

const icons: Record<string, LucideIcon> = { ArrowUpRight, CalendarCheck, CalendarClock, CalendarDays, CalendarOff, Mail, Newspaper, ShieldCheck, UserCheck, Video, Wallet, ClipboardCheck, CreditCard, FileCheck2, FolderOpen, NotebookPen, GraduationCap, Inbox, KeyRound, LayoutDashboard, Library, Megaphone, Receipt, Users };

type Props = {
  nav: NavItem[];
  user: { name: string; email: string; roleLabel: string };
  schoolName: string;
  switcher?: ReactNode;
  logout: () => Promise<void>;
  children: ReactNode;
};

export function PortalShell({ nav, user, schoolName, switcher, logout, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const groups = [...new Set(nav.map((n) => n.group))];
  const isActive = (href: string) => (href === "/portal" ? pathname === "/portal" : pathname.startsWith(href));
  const initials = user.name.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

  const panel = (id: string) => (
    <>
      <Link href="/portal" onClick={() => setOpen(false)} className="flex items-center gap-3 px-5 pb-4 pt-5">
        <Image src="/brand/logo.png" alt="" width={40} height={40} />
        <span className="min-w-0 leading-tight">
          <span className="block truncate font-semibold tracking-tight text-navy-900">{schoolName}</span>
          <span className="accent block text-[0.95rem]">School portal</span>
        </span>
      </Link>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2" aria-label="Portal">
        {groups.map((g) => (
          <div key={g}>
            <p className="mb-1.5 px-3 text-[0.72rem] font-medium text-muted">{g}</p>
            <ul className="space-y-0.5">
              {nav.filter((n) => n.group === g).map((n) => {
                const Icon = icons[n.icon] ?? LayoutDashboard;
                const active = isActive(n.href);
                return (
                  <li key={n.href}>
                    <Link href={n.href} onClick={() => setOpen(false)} className={`relative flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-medium transition-colors ${active ? "text-white" : "text-ink/75 hover:bg-ice hover:text-navy-900"}`}>
                      {active && <motion.span layoutId={`portal-active-${id}`} className="absolute inset-0 rounded-full bg-navy-900 shadow-chip" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                      <Icon className={`relative size-[18px] ${active ? "text-gold-400" : ""}`} />
                      <span className="relative">{n.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="p-3">
        <div className="flex items-center gap-3 rounded-2xl bg-cream p-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy-900 text-sm font-semibold text-gold-400">{initials}</span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm font-semibold text-navy-900">{user.name}</span>
            <span className="block truncate text-xs text-muted">{user.roleLabel}</span>
          </span>
          <form action={logout}>
            <button type="submit" aria-label="Sign out" title="Sign out" className="grid size-9 place-items-center rounded-full text-muted transition hover:bg-white hover:text-navy-900">
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh bg-sand lg:pl-[17.5rem]">
      <div className="dotgrid pointer-events-none fixed inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_60%)]" aria-hidden />

      {/* Floating sidebar */}
      <aside className="fixed bottom-3 left-3 top-3 z-40 hidden w-64 flex-col rounded-3xl border border-line bg-white shadow-card lg:flex">{panel("desk")}</aside>

      {/* Floating top bar */}
      <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
        <div className="flex h-[58px] items-center justify-between gap-3 rounded-full border border-line bg-white/85 pl-2 pr-2 shadow-card backdrop-blur-xl sm:pl-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button type="button" aria-label="Open menu" className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-white lg:hidden" onClick={() => setOpen(true)}>
              <Menu className="size-5" />
            </button>
            <p className="truncate text-sm text-muted">
              <span className="hidden sm:inline">Signed in as </span>
              <span className="font-semibold text-navy-900">{user.name}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            {switcher && <div className="hidden md:block">{switcher}</div>}
            <Link href="/" className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-ink/75 transition hover:text-navy-900">
              Website <ExternalLink className="size-3.5" />
            </Link>
          </div>
        </div>
        {/* On phones the school and session pickers get their own row. */}
        {switcher && <div className="mt-2 overflow-x-auto rounded-full border border-line bg-white/85 p-1.5 backdrop-blur-xl [scrollbar-width:none] md:hidden">{switcher}</div>}
      </header>

      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-navy-950/50 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside className="fixed bottom-3 left-3 top-3 z-50 flex w-72 max-w-[calc(100vw-1.5rem)] flex-col rounded-3xl border border-line bg-white shadow-lift lg:hidden" initial={{ x: "-110%" }} animate={{ x: 0 }} exit={{ x: "-110%" }} transition={{ type: "spring", stiffness: 320, damping: 34 }}>
              <button type="button" aria-label="Close menu" className="absolute right-3 top-4 grid size-9 place-items-center rounded-full bg-ice text-navy-900" onClick={() => setOpen(false)}>
                <X className="size-4" />
              </button>
              {panel("mobile")}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <main className="relative mx-auto w-full max-w-[1240px] px-4 py-7 sm:px-7">{children}</main>
    </div>
  );
}
