"use server";

import { headers } from "next/headers";
import { z } from "zod";
import type { FormState } from "@/components/portal/form";
import { db } from "@/lib/db";

const hits = new Map<string, { n: number; until: number }>();

/** Allows a handful of public form submissions per visitor per hour. */
async function throttled(kind: string, max: number) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const key = `${kind}|${ip}`;
  const now = Date.now();
  const e = hits.get(key);
  if (e && e.until > now) {
    if (e.n >= max) return true;
    e.n++;
  } else hits.set(key, { n: 1, until: now + 60 * 60 * 1000 });
  return false;
}

const t = (f: FormData, k: string, max = 300) => {
  const v = String(f.get(k) ?? "").trim().slice(0, max);
  return v ? v : null;
};

/** The school this website belongs to. */
async function websiteSchool() {
  return (await db.school.findFirst({ where: { name: { contains: "Everest" } }, orderBy: { id: "asc" } })) ?? (await db.school.findFirstOrThrow({ orderBy: { id: "asc" } }));
}

export async function submitInquiry(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { ok: true, message: "Thank you. We will reply within 1–2 business days." }; // honeypot
  const data = { name: `${t(f, "firstName", 80) ?? ""} ${t(f, "lastName", 80) ?? ""}`.trim(), email: t(f, "email", 160)?.toLowerCase() ?? "", topic: t(f, "topic", 80), phone: t(f, "phone", 40), message: t(f, "message", 4000) ?? "" };
  const ok = z.object({ name: z.string().min(2), email: z.string().email(), message: z.string().min(10) }).safeParse(data);
  if (!ok.success) return { message: "Please enter your name, a valid email and a message of at least 10 characters." };
  if (await throttled("inquiry", 5)) return { message: "You have sent several messages already. Please try again later or call us." };
  const school = await websiteSchool();
  await db.inquiry.create({ data: { ...data, schoolId: school.id } });
  return { ok: true, message: "Thank you. Your message has reached our office and we will reply within 1–2 business days." };
}

export async function submitApplication(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { ok: true, message: "Thank you. Your application has been received." };
  const name = t(f, "name", 120);
  const email = t(f, "email", 160)?.toLowerCase();
  const sectionId = Number(f.get("sectionId")) || 0;
  if (!name || name.length < 2 || !email || !z.string().email().safeParse(email).success) return { message: "Please enter the student's legal name and a valid email." };
  if (f.get("agree") !== "on") return { message: "Please confirm that the information is correct." };
  const school = await websiteSchool();
  const section = await db.section.findFirst({ where: { id: sectionId, schoolClass: { schoolId: school.id } }, include: { schoolClass: { include: { subjects: { select: { id: true } } } } } });
  if (!section) return { message: "Please choose a class and an enrollment option." };
  if (await throttled("application", 4)) return { message: "You have submitted several applications already. Please contact the school office." };
  const session = (await db.academicSession.findFirst({ where: { isCurrent: true } })) ?? (await db.academicSession.findFirstOrThrow({ orderBy: { startDate: "desc" } }));
  const dobRaw = t(f, "dob", 10);
  const dob = dobRaw && /^\d{4}-\d{2}-\d{2}$/.test(dobRaw) ? new Date(`${dobRaw}T00:00:00Z`) : null;
  const allowed = new Set(section.schoolClass.subjects.map((s) => s.id));
  const subjectIds = [...new Set(f.getAll("subjectIds").map(Number))].filter((id) => allowed.has(id)).slice(0, 12);

  await db.student.create({
    data: {
      schoolId: school.id,
      sessionId: session.id,
      sectionId: section.id,
      status: "PENDING",
      appliedOnline: true,
      name,
      email,
      phone: t(f, "phone", 40),
      gender: t(f, "gender", 20),
      dob,
      address: t(f, "address"),
      city: t(f, "city", 80),
      state: t(f, "state", 80),
      country: t(f, "country", 80),
      motherTongue: t(f, "motherTongue", 80),
      studentType: section.label,
      previousSchool: t(f, "previousSchool", 160),
      previousClass: t(f, "previousClass", 80),
      fatherName: t(f, "parentName", 120),
      fatherPhone: t(f, "parentPhone", 40),
      heardFrom: t(f, "heardFrom", 60),
      subjects: { create: subjectIds.map((subjectId) => ({ subjectId })) },
    },
  });
  return { ok: true, message: "Thank you. Your application has been received. Our admissions office will review it and email you the next steps." };
}
