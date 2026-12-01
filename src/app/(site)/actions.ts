"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/portal/form";
import { db } from "@/lib/db";
import { getCourse } from "@/lib/courses";
import { DOC_LIMITS, removeStored, saveUpload, type StoredFile } from "@/lib/files";
import { notifyApplicationReceived, notifyCourseOrder, notifyInquiryReceived } from "@/lib/notify";
import { nextNumber } from "@/lib/numbers";
import { ensurePayToken } from "@/lib/payments";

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

/** Optional parent email from a public form: kept only when it is valid and not the student's own address. */
const parentEmailOf = (f: FormData, studentEmail: string) => {
  const v = String(f.get("parentEmail") ?? "").trim().toLowerCase().slice(0, 160);
  return v && v !== studentEmail && z.string().email().safeParse(v).success ? v : null;
};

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
  const inquiry = await db.inquiry.create({ data: { ...data, schoolId: school.id } });
  notifyInquiryReceived(inquiry.id);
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

  // Documents are optional here. They are stored privately and only the admissions office can open them.
  const documents: (StoredFile & { kind: string })[] = [];
  try {
    for (const [field, kind] of [["idDocument", "ID document"], ["transcript", "Transcript"]] as const) {
      const saved = await saveUpload(f.get(field), "documents", DOC_LIMITS);
      if (saved) documents.push({ ...saved, kind });
    }
  } catch (e) {
    for (const d of documents) await removeStored(d.storedPath);
    return { message: e instanceof Error ? e.message : "A document could not be uploaded. Please try again." };
  }

  const created = await db.student.create({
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
      parentEmail: parentEmailOf(f, email),
      heardFrom: t(f, "heardFrom", 60),
      subjects: { create: subjectIds.map((subjectId) => ({ subjectId })) },
      documents: { create: documents },
    },
  });
  notifyApplicationReceived(created.id);
  return { ok: true, message: `Thank you. Your application${documents.length ? ` and ${documents.length === 1 ? "document" : "documents"}` : ""} has been received. Our admissions office will review it and email you the next steps.` };
}

/** Buying one course from its page: creates a waiting student record and an invoice, then opens the pay page. */
export async function orderCourse(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { ok: true, message: "Thank you. Your order has been received." };
  const course = getCourse(String(f.get("course") ?? ""));
  if (!course) return { message: "That course could not be found. Please reload the page." };
  const name = t(f, "name", 120);
  const email = t(f, "email", 160)?.toLowerCase();
  if (!name || name.length < 2 || !email || !z.string().email().safeParse(email).success) return { message: "Please enter the student\u2019s legal name and a valid email." };
  if (f.get("agree") !== "on") return { message: "Please confirm that the information is correct." };
  if (await throttled("order", 5)) return { message: "You have placed several orders already. Please contact the school office." };

  const school = await websiteSchool();
  const session = (await db.academicSession.findFirst({ where: { isCurrent: true } })) ?? (await db.academicSession.findFirstOrThrow({ orderBy: { startDate: "desc" } }));
  // The same course code can exist once per session; prefer the current one.
  const subjects = await db.subject.findMany({ where: { code: course.code, schoolClass: { schoolId: school.id } }, orderBy: { id: "desc" } });
  const subject = subjects.find((s) => s.sessionId === session.id) ?? subjects[0];

  const student = await db.student.create({
    data: {
      schoolId: school.id,
      sessionId: session.id,
      status: "PENDING",
      appliedOnline: true,
      name,
      email,
      phone: t(f, "phone", 40),
      fatherName: t(f, "parentName", 120),
      parentEmail: parentEmailOf(f, email),
      studentType: "Course order",
      note: `Ordered ${course.code} ${course.title} on the website.`,
      subjects: subject ? { create: { subjectId: subject.id } } : undefined,
    },
  });
  const invoice = await db.invoice.create({
    data: { studentId: student.id, label: `${course.code} ${course.title}`, description: `${course.grade}, 1 credit. Ordered on the website.`, amount: course.price, dateIssued: new Date(), number: await nextNumber(school.id, "lastInvoiceNo") },
  });
  const token = await ensurePayToken(invoice.id);
  notifyCourseOrder(invoice.id);
  redirect(`/pay/${token}`);
}
