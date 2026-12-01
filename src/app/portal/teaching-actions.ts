"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/portal/form";
import { audit, requireStaff, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { removeStored, saveUpload } from "@/lib/files";
import { notifyHomeworkMarked, notifyHomeworkSet } from "@/lib/notify";
import { myStudents, workContext } from "@/lib/school";
import { canEditTeaching, canManageSubject } from "@/lib/teaching";

const text = (f: FormData, k: string, max = 5000) => {
  const v = String(f.get(k) ?? "").trim().slice(0, max);
  return v ? v : null;
};
const num = (f: FormData, k: string) => {
  const v = Number(f.get(k));
  return Number.isFinite(v) && v > 0 ? v : null;
};
const day = (f: FormData, k: string) => {
  const v = text(f, k, 10);
  return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00Z`) : null;
};
const fail = (message: string): FormState => ({ ok: false, message });
const done = (message: string): FormState => ({ ok: true, message });

async function attempt(fn: () => Promise<FormState>): Promise<FormState> {
  try {
    return await fn();
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw e;
    return fail(e instanceof Error ? e.message : "Something went wrong. Please try again.");
  }
}

/** Staff member allowed to change teaching content for this subject, or an error. */
async function teacherFor(subjectId: number | null) {
  const user = await requireStaff();
  if (!canEditTeaching(user)) throw new Error("You do not have permission to do that.");
  const { schoolId } = await workContext(user);
  if (!subjectId || !(await canManageSubject(user, schoolId, subjectId))) throw new Error("Pick one of your subjects.");
  return user;
}

// ───────── Homework (teacher) ─────────

export async function saveHomework(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const id = num(f, "id");
    const existing = id ? await db.homework.findUnique({ where: { id } }) : null;
    if (id && !existing) return fail("That homework no longer exists.");
    const subjectId = existing?.subjectId ?? num(f, "subjectId");
    const user = await teacherFor(subjectId);
    const title = text(f, "title", 200);
    if (!title) return fail("Give the homework a title.");
    const file = await saveUpload(f.get("file"), "homework");
    const data = { title, description: text(f, "description"), dueDate: day(f, "dueDate"), ...(file ?? {}) };

    if (existing) {
      if (file) await removeStored(existing.storedPath);
      await db.homework.update({ where: { id: existing.id }, data });
      await audit(user, "update", "Homework", existing.id, title);
      revalidatePath(`/portal/homework/${existing.id}`);
      return done("Homework saved.");
    }
    const created = await db.homework.create({ data: { ...data, subjectId: subjectId!, createdById: user.id } });
    await audit(user, "create", "Homework", created.id, title);
    notifyHomeworkSet(created.id);
    redirect(`/portal/homework/${created.id}`);
  });
}

export async function deleteHomework(f: FormData) {
  const id = num(f, "id");
  const hw = id ? await db.homework.findUnique({ where: { id }, include: { submissions: { select: { storedPath: true } } } }) : null;
  if (!hw) return;
  const user = await teacherFor(hw.subjectId);
  await db.homework.delete({ where: { id: hw.id } });
  await Promise.all([removeStored(hw.storedPath), ...hw.submissions.map((s) => removeStored(s.storedPath))]);
  await audit(user, "delete", "Homework", hw.id, hw.title);
  redirect("/portal/homework");
}

export async function reviewSubmission(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const id = num(f, "id");
    const sub = id ? await db.homeworkSubmission.findUnique({ where: { id }, include: { homework: true } }) : null;
    if (!sub) return fail("That submission no longer exists.");
    const user = await teacherFor(sub.homework.subjectId);
    const mark = text(f, "mark", 40);
    const feedback = text(f, "feedback", 3000);
    if (!mark && !feedback) return fail("Enter a mark or some feedback.");
    await db.homeworkSubmission.update({ where: { id: sub.id }, data: { mark, feedback, reviewedAt: new Date() } });
    await audit(user, "review", "HomeworkSubmission", sub.id);
    if (!sub.reviewedAt) notifyHomeworkMarked(sub.id); // email once, not on every later edit
    revalidatePath(`/portal/homework/${sub.homeworkId}`);
    return done("Feedback saved. The student can see it now.");
  });
}

// ───────── Study materials (teacher) ─────────

export async function saveMaterial(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const subjectId = num(f, "subjectId");
    const user = await teacherFor(subjectId);
    const title = text(f, "title", 200);
    if (!title) return fail("Give the material a title.");
    const url = text(f, "url", 500);
    if (url && !/^https?:\/\/[^\s]+$/i.test(url)) return fail("The link must start with http:// or https://");
    const file = await saveUpload(f.get("file"), "materials");
    if (!url && !file) return fail("Add a link or upload a file.");
    const created = await db.studyMaterial.create({ data: { subjectId: subjectId!, title, description: text(f, "description", 2000), url, createdById: user.id, ...(file ?? {}) } });
    await audit(user, "create", "StudyMaterial", created.id, title);
    revalidatePath("/portal/materials");
    return done("Material shared with the students of this subject.");
  });
}

export async function deleteMaterial(f: FormData) {
  const id = num(f, "id");
  const m = id ? await db.studyMaterial.findUnique({ where: { id } }) : null;
  if (!m) return;
  const user = await teacherFor(m.subjectId);
  await db.studyMaterial.delete({ where: { id: m.id } });
  await removeStored(m.storedPath);
  await audit(user, "delete", "StudyMaterial", m.id, m.title);
  revalidatePath("/portal/materials");
}

// ───────── Homework (student) ─────────

export async function submitHomework(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const user = await requireUser();
    if (user.role !== "STUDENT") return fail("Only the student can hand in homework.");
    const homeworkId = num(f, "homeworkId");
    const hw = homeworkId ? await db.homework.findUnique({ where: { id: homeworkId } }) : null;
    if (!hw) return fail("That homework no longer exists.");
    // The student record that takes this subject.
    const mine = (await myStudents(user)).map((s) => s.id);
    const link = await db.studentSubject.findFirst({ where: { subjectId: hw.subjectId, studentId: { in: mine } }, orderBy: { studentId: "desc" } });
    if (!link) return fail("This homework is not for one of your courses.");

    const existing = await db.homeworkSubmission.findUnique({ where: { homeworkId_studentId: { homeworkId: hw.id, studentId: link.studentId } } });
    if (existing?.reviewedAt) return fail("Your teacher has already reviewed this homework, so it can no longer be changed.");
    const answer = text(f, "text", 10000);
    const file = await saveUpload(f.get("file"), "submissions");
    if (!answer && !file && !existing?.storedPath) return fail("Write your answer or attach a file.");

    if (existing) {
      if (file) await removeStored(existing.storedPath);
      await db.homeworkSubmission.update({ where: { id: existing.id }, data: { text: answer, submittedAt: new Date(), ...(file ?? {}) } });
    } else {
      await db.homeworkSubmission.create({ data: { homeworkId: hw.id, studentId: link.studentId, text: answer, ...(file ?? {}) } });
    }
    await audit(user, "submit", "Homework", hw.id);
    revalidatePath(`/portal/my/homework/${hw.id}`);
    return done(existing ? "Your homework was updated." : "Homework handed in. Your teacher can see it now.");
  });
}
