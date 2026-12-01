import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ArrowLeft, GraduationCap, ShieldCheck, Users } from "lucide-react";
import { Chip, ProgressChip, ToastChip } from "@/components/illustrations";
import { ActionForm } from "@/components/portal/form";
import { Submit } from "@/components/portal/submit";
import { getCurrentUser } from "@/lib/auth";
import { login } from "./actions";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/portal");
  return null;
}

async function ResetNotice({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  if ((await searchParams).reset !== "1") return null;
  return <p className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">Your new password is saved. Sign in with it below.</p>;
}

const who = [
  { icon: GraduationCap, title: "Students", text: "Courses, timetable, fees and results" },
  { icon: Users, title: "Parents", text: "Follow your child’s progress and invoices" },
  { icon: ShieldCheck, title: "Staff", text: "Admissions, classes, attendance and accounts" },
];

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="relative grid min-h-dvh bg-sand lg:grid-cols-[1fr_1.05fr]">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="dotgrid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_60%)]" aria-hidden />

      {/* Form */}
      <div className="relative flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <Image src="/brand/logo.png" alt="" width={40} height={40} />
            <span className="leading-none">
              <span className="block text-[1.02rem] font-semibold tracking-tight text-navy-900">Everest Academy</span>
              <span className="mt-1 block text-[0.6rem] font-semibold uppercase tracking-[0.3em] text-sky-600">Centre</span>
            </span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-sm font-medium text-navy-900 transition hover:border-navy-900/40">
            <ArrowLeft className="size-4" /> Website
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <p className="eyebrow">School portal</p>
          <h1 className="h-display mt-3 !text-[2.7rem] text-navy-900">
            Sign in <span className="accent">to your school.</span>
          </h1>
          <p className="mt-3 text-muted">Use the email address your school account was created with.</p>

          <Suspense fallback={null}>
            <ResetNotice searchParams={searchParams} />
          </Suspense>
          <div className="mt-8 rounded-3xl border border-line bg-white p-6 shadow-chip">
            <ActionForm action={login} className="space-y-4">
              <label className="block">
                <span className="p-label">Email</span>
                <input name="email" type="email" required autoComplete="username" className="p-input !py-3" />
              </label>
              <label className="block">
                <span className="p-label">Password</span>
                <input name="password" type="password" required autoComplete="current-password" className="p-input !py-3" />
              </label>
              <Submit className="p-btn-primary w-full !py-3">Sign in</Submit>
            </ActionForm>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-muted">
            <Link href="/forgot" className="font-semibold text-navy-900 underline decoration-sky-500/50 underline-offset-4 hover:decoration-sky-600">
              Forgot your password?
            </Link>{" "}
            No account yet? Contact the school office and they will set one up for you.
          </p>
        </div>
      </div>

      {/* Visual */}
      <div className="relative hidden p-3 lg:block">
        <div className="on-dark relative flex h-full flex-col justify-between overflow-hidden rounded-[2rem] bg-navy-900 p-10 text-white">
          <Image src="/images/library-study.webp" alt="" fill priority sizes="50vw" className="object-cover opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/60 to-navy-900/30" />
          <div className="relative h-56">
            <Chip className="left-0 top-2" delay={0.3}>
              <ProgressChip code="MHF4U" title="Advanced Functions" grade="Grade 12" percent={62} />
            </Chip>
            <Chip className="right-2 top-24" delay={0.55} drift={6}>
              <ToastChip title="Assignment graded" sub="Feedback sent by your teacher" />
            </Chip>
            <Chip className="left-24 top-40" delay={0.8}>
              <ToastChip title="Invoice paid" sub="Receipt sent" tone="gold" />
            </Chip>
          </div>
          <div className="relative">
            <h2 className="h-section max-w-md text-white">
              One place for students, parents, <span className="accent">teachers and staff.</span>
            </h2>
            <ul className="mt-8 grid gap-2.5">
              {who.map((w) => (
                <li key={w.title} className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.07] p-3.5 backdrop-blur">
                  <span className="grid size-10 place-items-center rounded-full bg-gold-500 text-navy-950">
                    <w.icon className="size-[18px]" />
                  </span>
                  <span className="leading-tight">
                    <span className="block font-semibold">{w.title}</span>
                    <span className="block text-sm text-white/65">{w.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
