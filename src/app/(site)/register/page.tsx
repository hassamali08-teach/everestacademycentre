import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { ClipboardList, MailCheck, Send } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { ApplicationForm } from "@/components/site-forms";
import { PageHero } from "@/components/ui";
import { db } from "@/lib/db";
import { classOptions } from "@/lib/options";
import { submitApplication } from "../actions";

export const metadata: Metadata = {
  title: "Register",
  description: "Apply online to Everest Academy Centre. Choose your class and courses and our admissions office will be in touch.",
};

async function Form() {
  await connection();
  const school = (await db.school.findFirst({ where: { name: { contains: "Everest" } }, orderBy: { id: "asc" } })) ?? (await db.school.findFirst({ orderBy: { id: "asc" } }));
  const classes = school ? await classOptions(school.id) : [];
  return <ApplicationForm action={submitApplication} classes={classes.filter((c) => c.sections.length)} />;
}

const next = [
  { icon: ClipboardList, title: "Fill in the form", text: "Student details, class and the courses you want." },
  { icon: Send, title: "Send your application", text: "It reaches our admissions office straight away." },
  { icon: MailCheck, title: "We email next steps", text: "Documents, fees and your portal login." },
];

export default function Register() {
  return (
    <>
      <PageHero
        eyebrow="Online registration"
        title="Apply to"
        accent="Everest Academy Centre."
        lead="It takes about five minutes. Tell us about the student, choose a class and courses, and our admissions office will email you the next steps."
        crumbs={[{ label: "Admissions", href: "/admissions" }, { label: "Register" }]}
      />
      <section className="container-x -mt-6 grid gap-8 pb-24 sm:-mt-12 lg:grid-cols-[1fr_19rem]">
        <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-3xl bg-white" />}>
          <Form />
        </Suspense>
        <Reveal delay={0.1} className="order-first lg:order-none lg:sticky lg:top-28 lg:self-start">
          <aside className="rounded-3xl border border-line bg-white p-6 shadow-card">
            <h2 className="font-semibold tracking-tight text-navy-900">What happens next</h2>
            <ol className="mt-5 space-y-5">
              {next.map((n, i) => (
                <li key={n.title} className="flex gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy-900 text-white">
                    <n.icon className="size-4" />
                  </span>
                  <span>
                    <span className="flex items-baseline gap-2 text-[0.95rem] font-semibold text-navy-900">
                      <span className="num text-lg text-gold-500">0{i + 1}</span> {n.title}
                    </span>
                    <span className="mt-0.5 block text-sm leading-snug text-muted">{n.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </aside>
        </Reveal>
      </section>
    </>
  );
}
