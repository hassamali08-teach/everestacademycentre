import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { site } from "@/lib/site";

const cols = [
  { title: "School", links: [["Our School", "/our-school"], ["Faculty & Staff", "/faculty-and-staff"], ["Alumni", "/alumni"], ["Contact", "/contact"]] },
  { title: "Admissions", links: [["High school programs", "/admissions"], ["Enrollment options", "/enrollment-options"], ["Tuition fees", "/tuition-fees"], ["Contact admissions", "/contact#details"]] },
  { title: "Courses", links: [["Grade 9", "/courses#grade-9"], ["Grade 10", "/courses#grade-10"], ["Grade 11", "/courses#grade-11"], ["Grade 12", "/courses#grade-12"], ["ESL", "/courses#esl"]] },
];

export function Footer({ year }: { year: number }) {
  return (
    <footer className="px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[2rem] bg-navy-950 text-white">
        <p aria-hidden className="pointer-events-none absolute -bottom-10 left-1/2 hidden -translate-x-1/2 select-none whitespace-nowrap text-[11rem] font-semibold leading-none tracking-tighter text-white/[0.035] lg:block">
          Everest Academy
        </p>
        <div className="container-x relative pb-9 pt-16 sm:pt-20">
          <div className="grid gap-12 lg:grid-cols-[1.25fr_2fr]">
            <div>
              <Link href="/" className="flex items-center gap-3">
                <Image src="/brand/logo.png" alt="" width={52} height={52} className="size-[52px]" />
                <span className="leading-tight">
                  <span className="block text-xl font-semibold tracking-tight">Everest Academy Centre</span>
                  <span className="block text-sm text-white/60">(Victoria Group Canada)</span>
                </span>
              </Link>
              <p className="mt-5 max-w-sm leading-relaxed text-white/60">{site.tagline}</p>
              <ul className="mt-7 space-y-2.5 text-sm text-white/75">
                <li>
                  <a href={site.phoneHref} className="flex items-center gap-3 transition hover:text-white">
                    <Phone className="size-4 text-gold-400" /> {site.phone}
                  </a>
                </li>
                <li>
                  <a href={`mailto:${site.email}`} className="flex items-center gap-3 transition hover:text-white">
                    <Mail className="size-4 text-gold-400" /> {site.email}
                  </a>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-gold-400" />
                  <span>
                    {site.address}
                    <span className="block text-white/50">Appointment only</span>
                  </span>
                </li>
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
              {cols.map((c) => (
                <div key={c.title}>
                  <h3 className="text-sm font-semibold text-gold-400">{c.title}</h3>
                  <ul className="mt-4 space-y-2.5">
                    {c.links.map(([label, href]) => (
                      <li key={href}>
                        <Link href={href} className="group inline-flex items-center gap-1 text-[0.95rem] text-white/70 transition hover:text-white">
                          {label}
                          <ArrowUpRight className="size-3.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-14 flex flex-col gap-2 border-t border-white/10 pt-6 text-sm text-white/45 sm:flex-row sm:items-center sm:justify-between">
            <p>© {year} {site.name}. All rights reserved.</p>
            <p>High school programs for Grades 9–12 · Online and Classroom</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
