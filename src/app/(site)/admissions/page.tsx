import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, CalendarClock, GraduationCap, Mail, Phone, ShieldCheck, UserRoundCheck, Users } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { FeatureCards, PageHero, SectionHead } from "@/components/ui";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Admissions", description: "High school programs for Grades 9–12 at Everest Academy Centre (Victoria Group Canada), with Online and Classroom learning options." };

const offer = [
  { icon: ShieldCheck, title: "Registered private school", text: "Officially registered with the Ontario Ministry of Education, assigned a BSID number, and listed as a recognized private school on the Ministry’s website." },
  { icon: GraduationCap, title: "OSSD credit courses", text: "Programs follow the Ontario curriculum and are recognized by universities and colleges in Canada and abroad." },
  { icon: Users, title: "Experienced faculty", text: "Teachers who are experienced in their respective fields." },
  { icon: CalendarClock, title: "Online and Classroom", text: "Learning options to suit different students, subject to program availability." },
  { icon: BookOpenCheck, title: "A wide range of subjects", text: "Including English, Mathematics, Science, and more." },
  { icon: UserRoundCheck, title: "Personalized attention", text: "Attention that meets each student’s unique needs." },
];

export default function Admissions() {
  return (
    <>
      <PageHero
        eyebrow="Admissions"
        title="High School"
        accent="Programs."
        lead="Explore our high school programs for Grades 9–12, with Online and Classroom learning options subject to program availability. For admission requirements, course selection, schedules and next steps, please contact our admissions team."
        image="/images/student-desk.webp"
        crumbs={[{ label: "Admissions" }]}
        pointsTitle="At a glance"
        points={["Grades 9, 10, 11 and 12", "Online and Classroom learning", "Ontario curriculum, OSSD credits", "Admissions team on hand to help"]}
      >
        <Link href="/contact" className="btn-primary">
          Contact us <ArrowRight className="size-4" />
        </Link>
        <Link href="/enrollment-options" className="btn-ghost">
          Enrollment options
        </Link>
        <Link href="/tuition-fees" className="btn-ghost">
          Tuition fees
        </Link>
      </PageHero>

      <section className="container-x py-20 sm:py-28">
        <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-end">
          <SectionHead eyebrow="Why choose Everest" title="High-quality education" accent="with personal guidance." />
          <Reveal delay={0.1}>
            <p className="lead">
              Everest Academy Centre (Victoria Group Canada) is a private international school based in Mississauga, Ontario, built on the belief that every student deserves access to flexible, engaging, and supportive learning opportunities
              that build leadership, confidence, and critical thinking.
            </p>
          </Reveal>
        </div>
        <div className="mt-12">
          <FeatureCards items={offer} columns={3} numbered={false} />
        </div>
      </section>

      <section className="px-3 pb-20 sm:px-5 sm:pb-24">
        <div className="on-dark relative mx-auto max-w-[1400px] overflow-hidden rounded-[2rem] bg-navy-950 text-white">
          <div className="absolute -right-32 -top-32 size-[30rem] rounded-full bg-navy-700/60 blur-[110px]" aria-hidden />
          <div className="container-x relative flex flex-wrap items-end justify-between gap-10 py-16 sm:py-20">
            <SectionHead light eyebrow="Admissions team" title="Questions about" accent="joining us?" lead="For admission requirements, course selection, schedules and next steps, please contact our admissions team." />
            <Reveal delay={0.15}>
              <ul className="space-y-3 text-lg">
                <li>
                  <a href={site.phoneHref} className="flex items-center gap-3 rounded-full border border-white/15 bg-white/[0.06] px-6 py-3.5 font-semibold transition hover:border-gold-400/50">
                    <Phone className="size-5 text-gold-400" /> {site.phone}
                  </a>
                </li>
                <li>
                  <a href={`mailto:${site.email}`} className="flex items-center gap-3 rounded-full border border-white/15 bg-white/[0.06] px-6 py-3.5 font-semibold transition hover:border-gold-400/50">
                    <Mail className="size-5 text-gold-400" /> {site.email}
                  </a>
                </li>
              </ul>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
