"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/portal/form";
import { audit, can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { DOC_LIMITS, removeStored, saveUpload } from "@/lib/files";
import { workContext } from "@/lib/school";

/** Office actions added after launch: documents, and the smaller modules carried over from the old system. */

const text = (f: FormData, k: string, max = 2000) => {
  const v = String(f.get(k) ?? "").trim().slice(0, max);
  return v ? v : null;
};
const num = (f: FormData, k: string) => {
  const v = Number(f.get(k));
  return Number.isFinite(v) && v > 0 ? v : null;
};
const fail = (message: string): FormState => ({ ok: false, message });
const done = (message: string): FormState => ({ ok: true, message });

async function guard(permission: string) {
  const user = await requireStaff();
  if (!can(user, permission)) throw new Error("You do not have permission to do that.");
  return { user, ...(await workContext(user)) };
}

async function attempt(fn: () => Promise<FormState>): Promise<FormState> {
  try {
    return await fn();
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw e;
    return fail(e instanceof Error ? e.message : "Something went wrong. Please try again.");
  }
}

// ───────── Student documents ─────────

export async function uploadDocument(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { user, schoolId } = await guard("edit_students");
    const studentId = num(f, "studentId");
    if (!studentId || !(await db.student.count({ where: { id: studentId, schoolId } }))) return fail("That student is not in this school.");
    const saved = await saveUpload(f.get("file"), "documents", DOC_LIMITS);
    if (!saved) return fail("Choose a file to upload.");
    const doc = await db.document.create({ data: { studentId, kind: text(f, "kind", 40) ?? "Other", ...saved } });
    await audit(user, "upload", "Document", doc.id, `${doc.kind} for student ${studentId}`);
    revalidatePath(`/portal/students/${studentId}`);
    return done("Document added.");
  });
}

export async function deleteDocument(f: FormData) {
  const { user, schoolId } = await guard("edit_students");
  const id = num(f, "id");
  const doc = id ? await db.document.findFirst({ where: { id, student: { schoolId } } }) : null;
  if (!doc) return;
  await db.document.delete({ where: { id: doc.id } });
  await removeStored(doc.storedPath);
  await audit(user, "delete", "Document", doc.id, `${doc.kind} for student ${doc.studentId}`);
  revalidatePath(`/portal/students/${doc.studentId}`);
}
