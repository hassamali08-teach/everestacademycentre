import type { Metadata } from "next";
import { EnrollmentTabs, type EnrollmentOption } from "@/components/enrollment-tabs";
import { Reveal } from "@/components/reveal";
import { CtaBand, PageHero, SectionHead } from "@/components/ui";

export const metadata: Metadata = {
  title: "Enrollment Options",
  description: "Part-time, full-time, mature and international enrollment options at Everest Academy Centre (Victoria Group Canada), with the documents each one needs.",
};

const options: EnrollmentOption[] = [
  {
    id: "part-time",
    title: "Part-Time Students",
    short: "Add one or two credits alongside your school.",
    intro: "Part-time enrollment is best for students who are:",
    points: ["Currently enrolled at another school and taking 1–2 additional courses with Everest.", "Looking to upgrade course marks, while still in school or after graduation.", "Studying abroad and want to take selected Canadian OSSD courses."],
    reqTitle: "Requirements",
    reqs: ["Must be currently enrolled in another school (Ontario or international), or upgrading after graduation."],
    docs: ["Government-issued photo ID (passport, driver’s license or health card).", "Most recent transcript or report card.", "Permission form from the home school (Ontario students only) to ensure credit transfer."],
  },
  {
    id: "full-time",
    title: "Full-Time Students",
    short: "Complete all credits and graduate with Everest.",
    intro: "Full-time enrollment is for students who want to complete all credits and graduate with an Ontario Secondary School Diploma (OSSD) from Everest Academy Centre (Victoria Group Canada).",
    points: [],
    reqTitle: "Requirements",
    reqs: ["Must withdraw from any current Ontario day school, if applicable.", "Must take at least 4 credits per academic year with Everest.", "Must complete at least 4 credits at the graduating grade level with Everest to be eligible for the OSSD."],
    docs: ["Government-issued photo ID (passport for international students).", "Complete academic transcript, including any post-secondary records.", "Proof of withdrawal from another Ontario school, if transferring.", "For international students: official transcripts translated into English, if needed."],
  },
  {
    id: "mature",
    title: "Mature Students (Adults)",
    short: "Return as an adult to finish or upgrade.",
    intro: "Everest Academy also supports adult learners who want to:",
    points: ["Earn their OSSD.", "Upgrade marks for post-secondary admission.", "Take prerequisite courses for a career or academic pathway change."],
    reqTitle: "Mature student criteria",
    reqs: ["Not currently enrolled in a high school.", "Have not attended high school for at least one year since turning 18."],
    docs: ["Government-issued photo ID (passport, driver’s license, health card or similar).", "Most recent transcript or post-secondary record."],
  },
  {
    id: "international",
    title: "International Students",
    short: "Join us from another country.",
    intro: "Everest Academy welcomes students worldwide. International learners can:",
    points: ["Take Canadian high school courses with Online and Classroom learning options.", "Earn credits toward the Ontario Secondary School Diploma (OSSD).", "Graduate with a Canadian diploma recognized by universities globally."],
    reqTitle: "Requirements",
    reqs: ["Take our English Placement Test and Math Placement Test, if applicable.", "For course selection, fees and enrollment arrangements, please contact our admissions team."],
    docs: ["Passport or government-issued ID.", "Official transcripts, with certified English translation if applicable."],
  },
];

const additional = ["University and College Preparation Programs", "Advanced English Language Programs", "Student Exchange Programs", "Summer Programs", "Other Programs offered from time to time"];

export default function Enrollment() {
  return (
    <>
      <PageHero
        eyebrow="Enrollment options"
        title="Four ways to study"
        accent="with Everest."
        lead="Whether you are adding a credit, completing your diploma, returning as an adult or studying from abroad, there is an option for you."
        crumbs={[{ label: "Admissions", href: "/admissions" }, { label: "Enrollment Options" }]}
      />
      <section className="container-x -mt-6 pb-10 sm:-mt-12">
        <Reveal>
          <EnrollmentTabs options={options} />
        </Reveal>
      </section>
      <section className="container-x pb-6 pt-10">
        <div className="grid gap-10 rounded-3xl border border-line bg-white p-7 sm:p-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <SectionHead eyebrow="Beyond the diploma" title="Additional" accent="Programs." lead="Additional programs may be offered periodically, subject to eligibility, scheduling and availability. Please contact us for current program information." />
          <Reveal delay={0.1}>
            <ul className="grid gap-3">
              {additional.map((p) => (
                <li key={p} className="flex items-center gap-3.5 rounded-2xl border border-line bg-cream px-5 py-4 font-medium text-navy-900">
                  <span className="size-2 shrink-0 rounded-full bg-gold-500" /> {p}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
