"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronDown, LogIn, Menu, X } from "lucide-react";
import { nav, site } from "@/lib/site";

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5">
      {/* Floating pill navigation */}
      <div
        className={`mx-auto flex h-[62px] max-w-[1180px] items-center justify-between gap-4 rounded-full border pl-3 pr-2.5 transition-all duration-300 sm:pl-5 ${
          scrolled || open ? "border-line bg-white/90 shadow-chip backdrop-blur-xl" : "border-transparent bg-white/60 backdrop-blur"
        }`}
      >
        <Link href="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <Image src="/brand/logo.png" alt="" width={40} height={40} priority className="size-10" />
          <span className="leading-none">
            <span className="block text-[1.02rem] font-semibold tracking-tight text-navy-900">Everest Academy</span>
            <span className="mt-1 block text-[0.6rem] font-semibold uppercase tracking-[0.3em] text-sky-600">Centre</span>
          </span>
        </Link>

        <nav className="hidden items-center lg:flex" aria-label="Main" onMouseLeave={() => setHovered(null)}>
          {nav.map((item) => {
            const active = pathname === item.href || ("children" in item && item.children.some((c) => c.href === pathname));
            return (
              <div key={item.label} className="group relative" onMouseEnter={() => setHovered(item.label)}>
                <Link href={item.href} className={`relative flex items-center gap-1 rounded-full px-3.5 py-2 text-[0.9rem] font-medium transition ${active ? "text-navy-900" : "text-ink/70 hover:text-navy-900"}`}>
                  {hovered === item.label && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-navy-900/[0.06]" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                  {item.label}
                  {"children" in item && <ChevronDown className="size-3.5 opacity-50 transition group-hover:rotate-180" />}
                </Link>
                {"children" in item && (
                  <div className="invisible absolute left-1/2 top-full w-[300px] -translate-x-1/2 translate-y-2 pt-4 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                    <div className="rounded-3xl border border-line bg-white p-2 shadow-chip">
                      {item.children.map((c) => (
                        <Link key={c.href} href={c.href} className="block rounded-2xl px-4 py-2.5 transition hover:bg-ice">
                          <span className="block text-sm font-semibold text-navy-900">{c.label}</span>
                          {"note" in c && <span className="mt-0.5 block text-[0.8rem] text-muted">{c.note}</span>}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <Link href="/login" className="hidden items-center gap-1.5 rounded-full px-3.5 py-2 text-[0.9rem] font-medium text-ink/75 transition hover:text-navy-900 md:flex">
            <LogIn className="size-4" /> Login
          </Link>
          <Link href="/register" className="btn-primary hidden !px-5 !py-2.5 sm:inline-flex">
            Register now
          </Link>
          <button type="button" className="grid size-10 place-items-center rounded-full border border-line bg-white lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-3 top-[84px] max-h-[calc(100dvh-100px)] overflow-y-auto rounded-3xl border border-line bg-white p-5 shadow-chip lg:hidden"
          >
            {nav.map((item) => (
              <div key={item.label} className="border-b border-line py-4 first:pt-1">
                <Link href={item.href} onClick={() => setOpen(false)} className="text-xl font-semibold tracking-tight text-navy-900">
                  {item.label}
                </Link>
                {"children" in item && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.children.map((c) => (
                      <Link key={c.href} href={c.href} onClick={() => setOpen(false)} className="rounded-full border border-line bg-ice px-3.5 py-1.5 text-sm text-ink/80">
                        {c.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <Link href="/register" onClick={() => setOpen(false)} className="btn-primary mt-5 w-full">
              Register now <ArrowRight className="size-4" />
            </Link>
            <Link href="/login" onClick={() => setOpen(false)} className="btn-ghost mt-2.5 w-full">
              <LogIn className="size-4" /> Portal login
            </Link>
            <a href={site.phoneHref} className="mt-4 block text-center text-sm text-muted">
              {site.phone}
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
