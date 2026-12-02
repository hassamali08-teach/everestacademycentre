import type { Metadata } from "next";
import { CalendarRange, GraduationCap, Wallet } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { CtaBand, PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Tuition Fees", description: "Annual tuition for Grades 9 to 12 at Everest Academy Centre (Victoria Group Canada), payment options, and scholarships and discounts." };

const sections = [
  { icon: Wallet, title: "Annual Tuition Fee", text: "Tuition for Grades 9, 10, 11 and 12 ranges from CAD 18,000 to CAD 24,000 per academic year. Admission fees, late payment fees and other administrative fees apply." },
  { icon: CalendarRange, title: "Payment Options", text: "Fees are payable annually and may be paid through approved installment plans." },
  { icon: GraduationCap, title: "Scholarships & Discounts", text: "Scholarships, tests and merit-based assessments may apply, subject to eligibility and availability." },
];

/** Information only: this page has no payment links, forms or buttons, by the school's instruction. */
export default function TuitionFees() {
  return (
    <>
      <PageHero eyebrow="Admissions" title="Tuition" accent="Fees." lead="Tuition Fees (Academic Year)" crumbs={[{ label: "Admissions", href: "/admissions" }, { label: "Tuition Fees" }]} />
      <section className="container-x -mt-6 pb-10 sm:-mt-12">
        <div className="grid gap-4 lg:grid-cols-3">
          {sections.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.07}>
              <article className="h-full rounded-3xl border border-line bg-white p-7 sm:p-8">
                <span className="grid size-12 place-items-center rounded-full bg-navy-900 text-white">
                  <s.icon className="size-5" />
                </span>
                <h2 className="mt-6 text-xl font-semibold tracking-tight text-navy-900">{s.title}</h2>
                <p className="mt-3 leading-relaxed text-muted">{s.text}</p>
              </article>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.2}>
          <p className="mt-6 rounded-3xl border border-line bg-cream px-7 py-5 text-[0.95rem] text-ink/85">All fees are quoted in Canadian Dollars (CAD). Exchange rates may vary for international payments.</p>
        </Reveal>
      </section>
      <CtaBand />
    </>
  );
}
