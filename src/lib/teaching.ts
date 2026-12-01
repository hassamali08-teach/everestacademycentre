import "server-only";
import type { Prisma } from "@prisma/client";
import { can, isAdmin, isStaff, type CurrentUser } from "./auth";
import { db } from "./db";
import { myStudents } from "./school";

/** Can this person see the homework and study material screens at all? */
export const canViewTeaching = (u: CurrentUser) => isStaff(u) && (isAdmin(u) || u.role === "TEACHER" || can(u, "view_homework") || can(u, "view_study_materials"));

/** Can this person add or change homework and materials? */
export const canEditTeaching = (u: CurrentUser) => isAdmin(u) || u.role === "TEACHER" || can(u, "edit_homework") || can(u, "edit_study_materials");

/**
 * Subjects a staff member may manage. Teachers are limited to the subjects assigned to them;
 * admins and office staff with permission see every subject in the school.
 */
export function subjectScope(u: CurrentUser, schoolId: number): Prisma.SubjectWhereInput {
  const school = { schoolClass: { schoolId } };
  if (u.role === "TEACHER" && u.staffId) return { ...school, teachers: { some: { staffId: u.staffId } } };
  return school;
}

export async function manageableSubjects(u: CurrentUser, schoolId: number) {
  return db.subject.findMany({ where: subjectScope(u, schoolId), orderBy: [{ code: "asc" }, { label: "asc" }], include: { schoolClass: true, _count: { select: { students: true } } } });
}

/** True when the staff member may manage this subject. */
export async function canManageSubject(u: CurrentUser, schoolId: number, subjectId: number) {
  return (await db.subject.count({ where: { id: subjectId, ...subjectScope(u, schoolId) } })) > 0;
}

/** Subject ids a student or parent can see: those on any of their student records. */
export async function familySubjectIds(u: CurrentUser) {
  const ids = (await myStudents(u)).map((s) => s.id);
  if (!ids.length) return { studentIds: [], subjectIds: [] };
  const rows = await db.studentSubject.findMany({ where: { studentId: { in: ids } }, select: { subjectId: true } });
  return { studentIds: ids, subjectIds: [...new Set(rows.map((r) => r.subjectId))] };
}

export const subjectName = (s: { code: string | null; label: string }) => (s.code ? `${s.code} ${s.label}` : s.label);
