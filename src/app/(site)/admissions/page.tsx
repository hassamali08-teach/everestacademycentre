import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, BookOpenCheck, CalendarClock, GraduationCap, Laptop, Mail, Phone, PlayCircle, ShieldCheck, SlidersHorizontal, UserRoundCheck, Users } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { FeatureCards, PageHero, SectionHead, SplitSection } from "@/components/ui";
import { fees, money } from "@/lib/courses";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Admissions", description: "How to apply to Everest Academy Centre and earn your Ontario Secondary School Diploma online." };

const offer = [
  { icon: ShieldCheck, title: "Registered private school", text: "Officially registered with the Ontario Ministry of Education, assigned a BSID number, and listed as a recognized private school on the Ministry’s website." },
  { icon: GraduationCap, title: "Accredited OSSD credit courses", text: "Programs follow the Ontario curriculum and are fully recognized by universities and colleges in Canada and abroad." },
  { icon: Users, title: "Experienced faculty", text: "Teachers who are experienced in their respective fields." },
  { icon: CalendarClock, title: "Flexible online learning", text: "Online learning options that suit busy schedules." },
  { icon: BookOpenCheck, title: "A wide range of subjects", text: "Including English, Mathematics, Science, and more." },
  { icon: UserRoundCheck, title: "Personalized attention", text: "Attention that meets each student’s unique needs." },
];

const how = [
  { icon: Laptop, title: "Getting started", text: "Once registered, students receive 24/7 access to their online courses for up to four months. Login details are sent by email, and courses can be accessed from any device." },
  { icon: PlayCircle, title: "Lessons & learning", text: "Courses are delivered through pre-recorded multimedia video lessons with teacher narration, interactive quizzes, and practice checks. Students progress at their own pace." },
  { icon: SlidersHorizontal, title: "Evaluations", text: "Assignments and unit evaluations are submitted online. Teachers may establish due dates based on the course structure and each student’s needs, and provide feedback and grades through the system." },
];

export default function Admissions() {
  return (
    <>
      <PageHero
        eyebrow="Admissions"
        title="Your pathway to academic success"
        accent="starts here."
        lead="Achieve excellence and earn your Ontario Secondary School Diploma with a school that is registered with the Ontario Ministry of Education."
        image="/images/student-desk.webp"
        crumbs={[{ label: "Admissions" }]}
        pointsTitle="Ready on day one"
        points={["24/7 access for up to four months", "Login details sent by email", "Works on any device", "Feedback and grades from your teacher"]}
      >
        <Link href="/register" className="btn-primary">
          Apply online <ArrowRight className="size-4" />
        </Link>
        <Link href="/enrollment-options" className="btn-ghost">
          Enrollment options
        </Link>
      </PageHero>

      <section className="container-x py-20 sm:py-28">
        <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-end">
          <SectionHead eyebrow="Why choose Everest" title="High-quality education" accent="with personal guidance." />
          <Reveal delay={0.1}>
            <p className="lead">
              Everest Academy Centre is a private international school based in Mississauga, Ontario, founded on the belief that every student deserves access to flexible, engaging, and supportive learning opportunities that build
              leadership, confidence, and critical thinking.
            </p>
          </Reveal>
        </div>
        <div className="mt-12">
          <FeatureCards items={offer} columns={3} numbered={false} />
        </div>
      </section>

      <SplitSection
        tone="sand"
        eyebrow="How it works"
        title="Self-paced, accredited,"
        accent="and 100% online."
        lead="Our programs follow the Ontario curriculum and are fully recognized by universities and colleges in Canada and abroad."
        image="/images/tutor.webp"
        badge={
          <span className="flex items-center gap-2">
            <BadgeCheck className="size-4 text-sky-600" /> Three steps from registration to report card
          </span>
        }
      >
        <FeatureCards items={how} />
      </SplitSection>

      {/* Register */}
      <section id="register" className="scroll-mt-28 px-3 py-20 sm:px-5 sm:py-24">
        <div className="on-dark relative mx-auto max-w-[1400px] overflow-hidden rounded-[2rem] bg-navy-950 text-white">
          <div className="absolute -right-32 -top-32 size-[30rem] rounded-full bg-navy-700/60 blur-[110px]" aria-hidden />
          <div className="container-x relative py-16 sm:py-20">
            <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
              <div>
                <SectionHead light eyebrow="Register" title="Ready to enrol?" accent="It takes five minutes." lead="Choose your courses, confirm the enrollment option that fits you, and send your application. Our admissions office reviews it and emails you the next steps." />
                <Reveal delay={0.15}>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <Link href="/register" className="btn bg-white text-navy-900 hover:-translate-y-0.5 hover:shadow-lift">
                      Apply online <ArrowRight className="size-4" />
                    </Link>
                    <Link href="/courses" className="btn-ghost-light">
                      Browse courses
                    </Link>
                  </div>
                  <p className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/65">
                    <a href={`mailto:${site.email}?subject=Registration%20inquiry`} className="flex items-center gap-2 hover:text-white">
                      <Mail className="size-4 text-gold-400" /> {site.email}
                    </a>
                    <a href={site.phoneHref} className="flex items-center gap-2 hover:text-white">
                      <Phone className="size-4 text-gold-400" /> {site.phone}
                    </a>
                  </p>
                </Reveal>
              </div>
              <ul className="space-y-3">
                {fees.map((f, i) => (
                  <Reveal key={f.id} delay={i * 0.08}>
                    <li className="flex items-center justify-between gap-5 rounded-3xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur transition duration-500 hover:border-gold-400/40">
                      <span className="text-[0.95rem] text-white/85">{f.name}</span>
                      <span className="shrink-0 text-3xl font-semibold tracking-tight text-gold-400">{money(f.price)}</span>
                    </li>
                  </Reveal>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
