import { createHash, randomBytes } from "node:crypto";
import type { StudentStatus } from "@prisma/client";
import { db } from "./db";

/**
 * Bulk student logins. One login per person, found by email address:
 *   - every record of the same student (one per session) is linked to the same login
 *   - an email used by two different students is skipped, because one login cannot belong to two people
 *   - an email that already belongs to a staff or parent account is skipped
 * Accounts are created without a password. The student chooses one through an invitation
 * link or "Forgot your password?", so no password is ever shown or emailed.
 */

const VALID = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const person = (name: string) => name.toLowerCase().replace(/\s+/g, " ").trim();
export const INVITE_DAYS = 7;

export type LoginGroup = { email: string; name: string; names: string[]; recordIds: number[]; reason?: string };

export async function studentLoginPlan(schoolId: number, includeInactive: boolean) {
  const statuses: StudentStatus[] = includeInactive ? ["ACTIVE", "INACTIVE", "GRADUATED"] : ["ACTIVE"];
  const students = await db.student.findMany({ where: { schoolId }, select: { id: true, name: true, email: true, userId: true, status: true }, orderBy: { id: "desc" } });
  const noEmail = students.filter((s) => !s.userId && statuses.includes(s.status) && !(s.email && VALID.test(s.email.trim()))).map((s) => ({ id: s.id, name: s.name }));

  const byEmail = new Map<string, typeof students>();
  for (const s of students) {
    const email = s.email?.trim().toLowerCase();
    if (email && VALID.test(email)) byEmail.set(email, [...(byEmail.get(email) ?? []), s]);
  }
  const accounts = new Map((await db.user.findMany({ where: { email: { in: [...byEmail.keys()] } }, select: { id: true, email: true, role: true } })).map((u) => [u.email, u]));

  const ready: LoginGroup[] = [];
  const skipped: LoginGroup[] = [];
  for (const [email, rows] of byEmail) {
    const waiting = rows.filter((r) => !r.userId && statuses.includes(r.status));
    if (!waiting.length) continue;
    const names = [...new Map(rows.map((r) => [person(r.name), r.name])).values()];
    const group: LoginGroup = { email, name: waiting[0].name, names, recordIds: rows.filter((r) => !r.userId).map((r) => r.id) };
    const account = accounts.get(email);
    if (names.length > 1) skipped.push({ ...group, reason: `Used by ${names.length} different students` });
    else if (account && account.role !== "STUDENT") skipped.push({ ...group, reason: `Already belongs to a ${account.role.toLowerCase().replace("_", " ")} account` });
    else ready.push(group);
  }
  return { ready, skipped, noEmail, withLogin: new Set(students.filter((s) => s.userId).map((s) => s.userId)).size };
}

export async function createStudentLogins(schoolId: number, includeInactive: boolean) {
  const { ready, skipped } = await studentLoginPlan(schoolId, includeInactive);
  let created = 0;
  let linked = 0;
  const userIds: string[] = [];
  for (const g of ready) {
    let account = await db.user.findUnique({ where: { email: g.email } });
    if (account && account.role !== "STUDENT") continue;
    if (!account) {
      account = await db.user.create({ data: { email: g.email, name: g.name, role: "STUDENT" } });
      created++;
    } else linked++;
    await db.student.updateMany({ where: { id: { in: g.recordIds }, schoolId, userId: null }, data: { userId: account.id } });
    userIds.push(account.id);
  }
  return { created, linked, skipped: skipped.length, userIds };
}

/** Student accounts of this school that have no password yet, so nobody can sign in to them until one is chosen. */
export async function loginsWithoutPassword(schoolId: number) {
  return db.user.findMany({ where: { role: "STUDENT", isActive: true, passwordHash: null, legacyHash: null, students: { some: { schoolId } } }, select: { id: true, email: true, name: true, createdAt: true }, orderBy: { name: "asc" } });
}

/** A one-time "choose your password" link for an account, valid for a week. Replaces any earlier link. */
export async function inviteToken(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db.passwordReset.deleteMany({ where: { userId } });
  await db.passwordReset.create({ data: { userId, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + INVITE_DAYS * 86400000) } });
  return token;
}
