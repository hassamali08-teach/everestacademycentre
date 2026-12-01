import { can, getCurrentUser, isStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { readStored } from "@/lib/files";
import { workContext } from "@/lib/school";
import { canManageSubject, canViewTeaching, familySubjectIds } from "@/lib/teaching";

const INLINE = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp"]);

/**
 * Sends a private file after checking that the signed-in person is allowed to have it:
 *   material, homework  → staff who manage the subject, or students/parents enrolled in it
 *   submission          → staff who manage the subject, or the student (or their parent) who sent it
 *   document            → office staff of the student's school who may see students or admissions, or the family
 */
export async function GET(_: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id: rawId } = await params;
  const id = Number(rawId);
  const user = await getCurrentUser();
  if (!user) return new Response("Sign in to download this file.", { status: 401 });
  if (!id) return new Response("Not found.", { status: 404 });

  let file: { fileName: string | null; storedPath: string | null; mimeType: string | null } | null = null;
  let subjectId = 0;
  let ownerStudentId: number | null = null;
  let documentSchoolId = 0;

  if (kind === "material") {
    const m = await db.studyMaterial.findUnique({ where: { id } });
    if (m) (file = m), (subjectId = m.subjectId);
  } else if (kind === "homework") {
    const h = await db.homework.findUnique({ where: { id } });
    if (h) (file = h), (subjectId = h.subjectId);
  } else if (kind === "submission") {
    const s = await db.homeworkSubmission.findUnique({ where: { id }, include: { homework: true } });
    if (s) (file = s), (subjectId = s.homework.subjectId), (ownerStudentId = s.studentId);
  }
  if (kind === "document") {
    const d = await db.document.findUnique({ where: { id }, include: { student: { select: { schoolId: true } } } });
    if (d) (file = d), (ownerStudentId = d.studentId), (documentSchoolId = d.student.schoolId);
  }
  if (!file?.storedPath || !file.fileName) return new Response("Not found.", { status: 404 });

  let allowed = false;
  if (isStaff(user)) {
    const { schoolId } = await workContext(user);
    allowed = kind === "document" ? schoolId === documentSchoolId && (can(user, "view_students") || can(user, "manage_admissions")) : canViewTeaching(user) && (await canManageSubject(user, schoolId, subjectId));
  } else {
    const mine = await familySubjectIds(user);
    allowed = ownerStudentId ? mine.studentIds.includes(ownerStudentId) : mine.subjectIds.includes(subjectId);
  }
  // Same answer whether the file is missing or simply not theirs.
  if (!allowed) return new Response("Not found.", { status: 404 });

  let body: Buffer;
  try {
    body = await readStored(file.storedPath);
  } catch {
    return new Response("This file is no longer available.", { status: 410 });
  }
  const type = file.mimeType ?? "application/octet-stream";
  const safeName = file.fileName.replace(/["\r\n]/g, "_");
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": type,
      "Content-Length": String(body.length),
      "Content-Disposition": `${INLINE.has(type) ? "inline" : "attachment"}; filename="${safeName.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
