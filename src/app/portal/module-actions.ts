"use server";

import { revalidatePath } from "next/cache";
import type { AttendanceStatus } from "@prisma/client";
import type { FormState } from "@/components/portal/form";
import { audit, can, isAdmin, isStaff, requireAdmin, requireStaff, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { nextNumber } from "@/lib/numbers";
import { KNOWN_PERMISSIONS } from "@/lib/permissions";
import { myStudents, workContext } from "@/lib/school";
import { canManageSubject } from "@/lib/teaching";

/** Staff attendance, leave, expenses, events, promotion and transfer, roles, live classes. */

const text = (f: FormData, k: string, max = 2000) => {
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
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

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

// ───────── Staff attendance ─────────

export async function saveStaffAttendance(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { user, schoolId } = await guard("take_staff_attendance");
    const date = day(f, "date");
    if (!date) return fail("Pick a date.");
    if (date > new Date()) return fail("Attendance cannot be taken for a future date.");
    const staff = await db.staff.findMany({ where: { schoolId, isActive: true }, select: { id: true } });
    let saved = 0;
    for (const s of staff) {
      const status = String(f.get(`s-${s.id}`) ?? "") as AttendanceStatus;
      if (!["PRESENT", "ABSENT", "LATE", "EXCUSED"].includes(status)) continue;
      await db.staffAttendance.upsert({ where: { staffId_date: { staffId: s.id, date } }, create: { staffId: s.id, date, status }, update: { status } });
      saved++;
    }
    await audit(user, "staff-attendance", "School", schoolId, `${date.toISOString().slice(0, 10)}: ${saved}`);
    revalidatePath("/portal/staff-attendance");
    return done(`Attendance saved for ${plural(saved, "staff member")}.`);
  });
}

// ───────── Leave ─────────

export async function requestLeave(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const user = await requireUser();
    const startDate = day(f, "startDate");
    const endDate = day(f, "endDate") ?? startDate;
    const reason = text(f, "reason", 1000);
    if (!startDate || !endDate || !reason) return fail("Enter the dates and a reason.");
    if (endDate < startDate) return fail("The last day must be on or after the first day.");
    if ((endDate.getTime() - startDate.getTime()) / 86400000 > 120) return fail("A single request can cover at most 120 days.");

    if (isStaff(user)) {
      const { schoolId } = await workContext(user);
      // Office staff with permission can enter leave for a colleague; everyone else only for themselves.
      const forStaff = num(f, "staffId");
      const staff = forStaff && can(user, "edit_staff_leaves") ? await db.staff.findFirst({ where: { id: forStaff, schoolId } }) : user.staffId ? await db.staff.findFirst({ where: { id: user.staffId, schoolId } }) : null;
      if (!staff) return fail("Your account has no staff profile in this school, so there is nobody to request leave for.");
      await db.leave.create({ data: { schoolId, staffId: staff.id, startDate, endDate, reason } });
      revalidatePath("/portal/leave");
      return done("Leave request sent.");
    }

    const records = await myStudents(user);
    const record = records.find((r) => r.id === num(f, "studentId")) ?? records[0];
    if (!record) return fail("No student record is linked to your account.");
    await db.leave.create({ data: { schoolId: record.schoolId, studentId: record.id, startDate, endDate, reason } });
    revalidatePath("/portal/my/leave");
    return done("Leave request sent to the school office.");
  });
}

export async function decideLeave(f: FormData) {
  const user = await requireStaff();
  const { schoolId } = await workContext(user);
  const id = num(f, "id");
  const status = String(f.get("status"));
  const leave = id ? await db.leave.findFirst({ where: { id, schoolId } }) : null;
  if (!leave || !["APPROVED", "REJECTED", "PENDING"].includes(status)) return;
  if (!can(user, leave.staffId ? "edit_staff_leaves" : "edit_student_leaves")) return;
  // Nobody decides their own request.
  if (leave.staffId && leave.staffId === user.staffId && !isAdmin(user)) return;
  await db.leave.update({ where: { id: leave.id }, data: { status, decidedBy: user.name } });
  await audit(user, `leave-${status.toLowerCase()}`, "Leave", leave.id);
  revalidatePath("/portal/leave");
}

export async function withdrawLeave(f: FormData) {
  const user = await requireUser();
  const id = num(f, "id");
  const leave = id ? await db.leave.findUnique({ where: { id } }) : null;
  if (!leave || leave.status !== "PENDING") return;
  const mine = isStaff(user) ? !!leave.staffId && leave.staffId === user.staffId : !!leave.studentId && (await myStudents(user)).some((s) => s.id === leave.studentId);
  if (!mine) return;
  await db.leave.delete({ where: { id: leave.id } });
  revalidatePath("/portal/leave");
  revalidatePath("/portal/my/leave");
}

// ───────── Expenses ─────────

export async function addExpense(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { user, schoolId } = await guard("add_expenses");
    const label = text(f, "label", 200);
    const amount = Number(f.get("amount"));
    const date = day(f, "date");
    if (!label || !date) return fail("Enter what the expense was for and its date.");
    if (!(amount > 0) || amount > 10_000_000) return fail("Enter an amount greater than zero.");
    const expense = await db.expense.create({ data: { schoolId, label, amount, date, category: text(f, "category", 60), note: text(f, "note", 500) } });
    await audit(user, "create", "Expense", expense.id, `${label} ${amount}`);
    revalidatePath("/portal/expenses");
    return done("Expense added.");
  });
}

export async function deleteExpense(f: FormData) {
  const { user, schoolId } = await guard("delete_expenses");
  const id = num(f, "id");
  if (!id) return;
  const { count } = await db.expense.deleteMany({ where: { id, schoolId } });
  if (count) await audit(user, "delete", "Expense", id);
  revalidatePath("/portal/expenses");
}

// ───────── Events ─────────

export async function addEvent(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { schoolId } = await guard("add_events");
    const title = text(f, "title", 200);
    const date = day(f, "date");
    if (!title || !date) return fail("Enter a title and a date.");
    await db.event.create({ data: { schoolId, title, date, body: text(f, "body", 2000) } });
    revalidatePath("/portal/events");
    return done("Event added. Students and parents can see it under Notices.");
  });
}

export async function deleteEvent(f: FormData) {
  const { schoolId } = await guard("delete_events");
  const id = num(f, "id");
  if (id) await db.event.deleteMany({ where: { id, schoolId } });
  revalidatePath("/portal/events");
}

// ───────── Promotion and transfer ─────────

/** Copies the chosen students into another session and class. Their old records stay as history. */
export async function promoteStudents(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { user, schoolId } = await guard("manage_promote");
    const toSessionId = num(f, "toSessionId");
    const toSectionId = num(f, "toSectionId");
    const ids = [...new Set(f.getAll("ids").map(Number).filter(Boolean))];
    if (!toSessionId || !(await db.academicSession.count({ where: { id: toSessionId } }))) return fail("Pick the session to promote into.");
    if (!toSectionId || !(await db.section.count({ where: { id: toSectionId, schoolClass: { schoolId } } }))) return fail("Pick the class and section to promote into.");
    if (!ids.length) return fail("Tick at least one student.");
    const students = await db.student.findMany({ where: { id: { in: ids }, schoolId } });
    let moved = 0;
    let skipped = 0;
    for (const s of students) {
      if (s.sessionId === toSessionId) {
        skipped++;
        continue;
      }
      // The same person already has a record in the target session: do not create a second one.
      const same = await db.student.count({ where: { schoolId, sessionId: toSessionId, OR: [...(s.userId ? [{ userId: s.userId }] : []), ...(s.enrollmentNumber ? [{ enrollmentNumber: s.enrollmentNumber }] : []), { name: s.name, dob: s.dob }] } });
      if (same) {
        skipped++;
        continue;
      }
      const { id: _id, legacyId: _legacy, createdAt: _c, updatedAt: _u, rollNumber: _r, ...copy } = s;
      await db.student.create({ data: { ...copy, sessionId: toSessionId, sectionId: toSectionId, status: "ACTIVE", appliedOnline: false, note: null } });
      moved++;
    }
    await audit(user, "promote", "AcademicSession", toSessionId, `${moved} promoted, ${skipped} skipped`);
    revalidatePath("/portal", "layout");
    return done(`${plural(moved, "student")} promoted.${skipped ? ` ${skipped} skipped because they are already in that session.` : ""} Choose their courses on each student page.`);
  });
}

export async function transferStudent(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { user, schoolId } = await guard("manage_transfer_student");
    const id = num(f, "id");
    const s = id ? await db.student.findFirst({ where: { id, schoolId } }) : null;
    if (!s) return fail("Pick a student from this school.");
    if (s.status === "TRANSFERRED") return fail("That student was already transferred.");
    const toSchoolId = num(f, "toSchoolId");
    const other = toSchoolId && toSchoolId !== schoolId ? await db.school.findFirst({ where: { id: toSchoolId, isActive: true } }) : null;
    const elsewhere = text(f, "toName", 160);
    if (!other && !elsewhere) return fail("Choose the school the student is moving to, or type its name.");
    const destination = other?.name ?? elsewhere!;
    const today = new Date().toISOString().slice(0, 10);

    await db.student.update({ where: { id: s.id }, data: { status: "TRANSFERRED", note: [s.note, `Transferred to ${destination} on ${today}.`].filter(Boolean).join("\n") } });
    if (other) {
      const { id: _id, legacyId: _legacy, createdAt: _c, updatedAt: _u, rollNumber: _r, sectionId: _s, ...copy } = s;
      await db.student.create({
        data: { ...copy, schoolId: other.id, status: "ACTIVE", appliedOnline: false, admissionDate: new Date(), admissionNumber: await nextNumber(other.id, "lastAdmissionNo"), enrollmentNumber: await nextNumber(other.id, "lastEnrollmentNo"), note: `Transferred from another school in this system on ${today}.` },
      });
    }
    await audit(user, "transfer", "Student", s.id, destination);
    revalidatePath("/portal", "layout");
    return done(`${s.name} is marked as transferred to ${destination}.${other ? " A new record was created there; its office should assign a class." : ""}`);
  });
}

// ───────── Roles and permissions ─────────

export async function saveRole(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const user = await requireAdmin();
    const { schoolId } = await workContext(user);
    const id = num(f, "id");
    const name = text(f, "name", 60);
    if (!name) return fail("Give the role a name.");
    const picked = f.getAll("permissions").map(String).filter((p) => KNOWN_PERMISSIONS.has(p));
    if (id) {
      const role = await db.staffRole.findFirst({ where: { id, schoolId } });
      if (!role) return fail("That role is not in this school.");
      // Permissions from the old system that this screen does not list are kept untouched.
      const kept = role.permissions.filter((p) => !KNOWN_PERMISSIONS.has(p));
      await db.staffRole.update({ where: { id }, data: { name, permissions: [...new Set([...kept, ...picked])] } });
      await audit(user, "update", "StaffRole", id, `${name}: ${picked.length} permissions`);
      revalidatePath("/portal/roles");
      return done(`${name} saved. The change applies the next time those staff open a page.`);
    }
    const role = await db.staffRole.create({ data: { schoolId, name, permissions: picked } });
    await audit(user, "create", "StaffRole", role.id, name);
    revalidatePath("/portal/roles");
    return done(`Role ${name} created. Tick its permissions below.`);
  });
}

export async function deleteRole(f: FormData) {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  const id = num(f, "id");
  const role = id ? await db.staffRole.findFirst({ where: { id, schoolId }, include: { _count: { select: { staff: true } } } }) : null;
  if (!role || role._count.staff > 0) return;
  await db.staffRole.delete({ where: { id: role.id } });
  await audit(user, "delete", "StaffRole", role.id, role.name);
  revalidatePath("/portal/roles");
}

// ───────── Live classes ─────────

/** Reads a "datetime-local" value as Toronto time (the school's time zone) and returns the moment in UTC. */
function torontoTime(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const guess = new Date(`${value}:00Z`);
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(guess).map((p) => [p.type, Number(p.value)]));
  const shown = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  return new Date(guess.getTime() - (shown - guess.getTime()));
}

export async function saveLiveClass(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const user = await requireStaff();
    if (!(isAdmin(user) || user.role === "TEACHER" || can(user, "add_live_classes"))) return fail("You do not have permission to do that.");
    const { schoolId } = await workContext(user);
    const subjectId = num(f, "subjectId");
    if (!subjectId || !(await canManageSubject(user, schoolId, subjectId))) return fail("Pick one of your subjects.");
    const title = text(f, "title", 200);
    const startsAt = torontoTime(text(f, "startsAt", 16));
    const url = text(f, "url", 500);
    if (!title || !startsAt) return fail("Enter a title and the start date and time.");
    let link: URL | null = null;
    try {
      link = new URL(url ?? "");
    } catch {}
    if (!link || link.protocol !== "https:") return fail("Paste the full meeting link, starting with https://");
    const durationMin = Math.min(Math.max(num(f, "durationMin") ?? 60, 10), 480);
    const row = await db.liveClass.create({ data: { subjectId, title, url: link.toString(), startsAt, durationMin, createdById: user.id } });
    await audit(user, "create", "LiveClass", row.id, title);
    revalidatePath("/portal/live-classes");
    return done("Live class scheduled. Students of the subject can see it and join from their portal.");
  });
}

export async function deleteLiveClass(f: FormData) {
  const user = await requireStaff();
  if (!(isAdmin(user) || user.role === "TEACHER" || can(user, "delete_live_classes"))) return;
  const { schoolId } = await workContext(user);
  const id = num(f, "id");
  const row = id ? await db.liveClass.findUnique({ where: { id } }) : null;
  if (!row || !(await canManageSubject(user, schoolId, row.subjectId))) return;
  await db.liveClass.delete({ where: { id: row.id } });
  revalidatePath("/portal/live-classes");
}
