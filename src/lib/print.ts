import "server-only";
import { notFound } from "next/navigation";
import { can, isStaff, requireUser } from "./auth";
import { db } from "./db";
import { myStudents, workContext } from "./school";

/**
 * Who may open a printable page: office staff of the student's school with the given permission,
 * or the student and their linked parent. Anyone else gets "not found".
 */
export async function studentForPrint(id: number, permission = "view_students", staffOnly = false) {
  const user = await requireUser();
  const student = id ? await db.student.findUnique({ where: { id }, include: { school: true, session: true, section: { include: { schoolClass: true } }, subjects: { include: { subject: true }, orderBy: { subject: { code: "asc" } } } } }) : null;
  if (!student) notFound();
  const staff = isStaff(user);
  if (staff) {
    const { schoolId } = await workContext(user);
    if (schoolId !== student.schoolId || !can(user, permission)) notFound();
  } else if (staffOnly || !(await myStudents(user)).some((s) => s.id === student.id)) notFound();
  return { user, student, staff };
}

export const longDate = (d: Date | null | undefined) => (d ? new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(d) : "—");
export const cad = (n: unknown) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(Number(n));
