import { createHash, randomBytes } from "node:crypto";
import type { StudentStatus, UserRole } from "@prisma/client";
import { db } from "./db";

/**
 * Bulk portal logins for students and parents. One login per person, found by email address:
 *   - every record of the same student (one per session) is linked to the same login
 *   - a parent login is linked to every child whose record carries that parent email
 *   - an email used by two different students is skipped, because one login cannot belong to two people
 *   - an email that already belongs to another kind of account is skipped
 * Accounts are created without a password. The person chooses one through an invitation
 * link or "Forgot your password?", so no password is ever shown or emailed.
 */

const VALID = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = (email: string | null | undefined) => {
  const v = email?.trim().toLowerCase();
  return v && VALID.test(v) ? v : null;
};
const person = (name: string) => name.toLowerCase().replace(/\s+/g, " ").trim();
const statusesFor = (includeInactive: boolean): StudentStatus[] => (includeInactive ? ["ACTIVE", "INACTIVE", "GRADUATED"] : ["ACTIVE"]);
const roleWords = (role: UserRole) => role.toLowerCase().replace("_", " ");
export const INVITE_DAYS = 7;

export type LoginGroup = { email: string; name: string; names: string[]; recordIds: number[]; reason?: string };

// ───────── Students ─────────

export async function studentLoginPlan(schoolId: number, includeInactive: boolean) {
  const statuses = statusesFor(includeInactive);
  const students = await db.student.findMany({ where: { schoolId }, select: { id: true, name: true, email: true, userId: true, status: true }, orderBy: { id: "desc" } });
  const noEmail = students.filter((s) => !s.userId && statuses.includes(s.status) && !clean(s.email)).map((s) => ({ id: s.id, name: s.name }));

  const byEmail = new Map<string, typeof students>();
  for (const s of students) {
    const email = clean(s.email);
    if (email) byEmail.set(email, [...(byEmail.get(email) ?? []), s]);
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
    else if (account && account.role !== "STUDENT") skipped.push({ ...group, reason: `Already belongs to a ${roleWords(account.role)} account` });
    else ready.push(group);
  }
  return { ready, skipped, noEmail, withLogin: new Set(students.filter((s) => s.userId).map((s) => s.userId)).size };
}

export async function createStudentLogins(schoolId: number, includeInactive: boolean) {
  const { ready, skipped } = await studentLoginPlan(schoolId, includeInactive);
  let created = 0;
  let linked = 0;
  for (const g of ready) {
    let account = await db.user.findUnique({ where: { email: g.email } });
    if (account && account.role !== "STUDENT") continue;
    if (!account) {
      account = await db.user.create({ data: { email: g.email, name: g.name, role: "STUDENT" } });
      created++;
    } else linked++;
    await db.student.updateMany({ where: { id: { in: g.recordIds }, schoolId, userId: null }, data: { userId: account.id } });
  }
  return { created, linked, skipped: skipped.length };
}

// ───────── Parents ─────────

export async function parentLoginPlan(schoolId: number, includeInactive: boolean) {
  const statuses = statusesFor(includeInactive);
  const students = await db.student.findMany({ where: { schoolId }, select: { id: true, name: true, email: true, parentEmail: true, parentUserId: true, fatherName: true, motherName: true, status: true }, orderBy: { id: "desc" } });
  const missing = new Set(students.filter((s) => !s.parentUserId && statuses.includes(s.status) && !clean(s.parentEmail)).map((s) => person(s.name))).size;

  const byEmail = new Map<string, typeof students>();
  for (const s of students) {
    const email = clean(s.parentEmail);
    if (email) byEmail.set(email, [...(byEmail.get(email) ?? []), s]);
  }
  const accounts = new Map((await db.user.findMany({ where: { email: { in: [...byEmail.keys()] } }, select: { id: true, email: true, role: true } })).map((u) => [u.email, u]));

  const ready: LoginGroup[] = [];
  const skipped: LoginGroup[] = [];
  for (const [email, rows] of byEmail) {
    const waiting = rows.filter((r) => !r.parentUserId && statuses.includes(r.status));
    if (!waiting.length) continue;
    const children = [...new Map(rows.map((r) => [person(r.name), r.name])).values()];
    const first = waiting[0];
    const group: LoginGroup = { email, name: first.fatherName?.trim() || first.motherName?.trim() || `Parent of ${first.name}`, names: children, recordIds: rows.filter((r) => !r.parentUserId).map((r) => r.id) };
    const account = accounts.get(email);
    if (rows.some((r) => clean(r.email) === email)) skipped.push({ ...group, reason: "Same as the student’s own email" });
    else if (account && account.role !== "PARENT") skipped.push({ ...group, reason: `Already belongs to a ${roleWords(account.role)} account` });
    else ready.push(group);
  }
  return { ready, skipped, missing, withLogin: new Set(students.filter((s) => s.parentUserId).map((s) => s.parentUserId)).size };
}

export async function createParentLogins(schoolId: number, includeInactive: boolean) {
  const { ready, skipped } = await parentLoginPlan(schoolId, includeInactive);
  let created = 0;
  let linked = 0;
  for (const g of ready) {
    let account = await db.user.findUnique({ where: { email: g.email } });
    if (account && account.role !== "PARENT") continue;
    if (!account) {
      account = await db.user.create({ data: { email: g.email, name: g.name, role: "PARENT" } });
      created++;
    } else linked++;
    await db.student.updateMany({ where: { id: { in: g.recordIds }, schoolId, parentUserId: null }, data: { parentUserId: account.id } });
  }
  return { created, linked, skipped: skipped.length };
}

/**
 * Fills in parent emails from a pasted or uploaded list. Each line: the student's enrollment number
 * (or admission number, or the student's own email), then the parent's email. Commas, semicolons or tabs.
 */
export async function importParentEmails(schoolId: number, raw: string) {
  const lines = raw.replace(/^﻿/, "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 5000);
  const students = await db.student.findMany({ where: { schoolId }, select: { id: true, email: true, enrollmentNumber: true, admissionNumber: true } });
  const find = (key: string) => {
    const k = key.toLowerCase();
    return students.filter((s) => s.enrollmentNumber?.toLowerCase() === k || s.admissionNumber?.toLowerCase() === k || clean(s.email) === k);
  };
  let updated = 0;
  let people = 0;
  const problems: string[] = [];
  const pending: { ids: number[]; email: string }[] = [];
  lines.forEach((line, i) => {
    const cells = line.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, "")).filter(Boolean);
    if (i === 0 && cells.length >= 2 && !cells.some((c) => VALID.test(c))) return; // header row
    const email = clean(cells[1]);
    if (cells.length < 2 || !email) return void problems.push(`Line ${i + 1}: needs a student number and a valid parent email`);
    const matches = find(cells[0]);
    if (!matches.length) return void problems.push(`Line ${i + 1}: no student found for “${cells[0].slice(0, 40)}”`);
    if (matches.some((m) => clean(m.email) === email)) return void problems.push(`Line ${i + 1}: that is the student’s own email, not a parent’s`);
    pending.push({ ids: matches.map((m) => m.id), email });
  });
  for (const p of pending) {
    const r = await db.student.updateMany({ where: { id: { in: p.ids }, schoolId }, data: { parentEmail: p.email } });
    updated += r.count;
    people++;
  }
  return { people, updated, problems };
}

// ───────── Invitations ─────────

/** Student and parent accounts of this school that have no password yet, so nobody can sign in to them until one is chosen. */
export async function loginsWithoutPassword(schoolId: number) {
  return db.user.findMany({
    where: { isActive: true, passwordHash: null, legacyHash: null, OR: [{ role: "STUDENT", students: { some: { schoolId } } }, { role: "PARENT", children: { some: { schoolId } } }] },
    select: { id: true, email: true, name: true, role: true, createdAt: true, children: { where: { schoolId }, select: { name: true } } },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
}

/** A one-time "choose your password" link for an account, valid for a week. Replaces any earlier link. */
export async function inviteToken(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db.passwordReset.deleteMany({ where: { userId } });
  await db.passwordReset.create({ data: { userId, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + INVITE_DAYS * 86400000) } });
  return token;
}
