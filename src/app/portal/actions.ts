"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { AttendanceStatus, InquiryStatus, StudentStatus, UserRole } from "@prisma/client";
import type { FormState } from "@/components/portal/form";
import { audit, can, isStaff, requireAdmin, requireStaff, requireUser, setActiveSchool, type CurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/passwords";
import { notifyInvoiceIssued, notifyPaymentReceived } from "@/lib/notify";
import { ensurePayToken } from "@/lib/payments";
import { myStudents, nextNumber, setTerm, workContext } from "@/lib/school";

const text = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v ? v : null;
};
const num = (f: FormData, k: string) => {
  const v = Number(f.get(k));
  return Number.isFinite(v) && v > 0 ? v : null;
};
const day = (f: FormData, k: string) => {
  const v = text(f, k);
  return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00Z`) : null;
};
const fail = (message: string): FormState => ({ ok: false, message });
const done = (message: string): FormState => ({ ok: true, message });

async function guard(permission: string) {
  const user = await requireStaff();
  if (!can(user, permission)) throw new Error("You do not have permission to do that.");
  const ctx = await workContext(user);
  return { user, ...ctx };
}

/** Wraps an action so a thrown error becomes a message on the form instead of a crash. */
async function attempt(fn: () => Promise<FormState>): Promise<FormState> {
  try {
    return await fn();
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw e;
    return fail(e instanceof Error ? e.message : "Something went wrong. Please try again.");
  }
}

async function studentInSchool(id: number, schoolId: number) {
  const s = await db.student.findFirst({ where: { id, schoolId } });
  if (!s) throw new Error("That student is not in this school.");
  return s;
}

// ───────── Working context ─────────

export async function switchSchool(form: FormData) {
  const user = await requireStaff();
  const id = num(form, "schoolId");
  if (user.role === "SUPER_ADMIN" && id) await setActiveSchool(id);
  revalidatePath("/portal", "layout");
}

export async function switchTerm(form: FormData) {
  await requireStaff();
  const id = num(form, "sessionId");
  if (id) await setTerm(id);
  revalidatePath("/portal", "layout");
}

// ───────── Students ─────────

const studentSchema = z.object({
  name: z.string().min(2, "Enter the student's full name."),
  email: z.string().email("Enter a valid email.").nullable(),
});

function studentData(f: FormData) {
  return {
    name: text(f, "name") ?? "",
    email: text(f, "email")?.toLowerCase() ?? null,
    phone: text(f, "phone"),
    gender: text(f, "gender"),
    dob: day(f, "dob"),
    address: text(f, "address"),
    city: text(f, "city"),
    state: text(f, "state"),
    country: text(f, "country"),
    studentType: text(f, "studentType"),
    rollNumber: text(f, "rollNumber"),
    fatherName: text(f, "fatherName"),
    fatherPhone: text(f, "fatherPhone"),
    parentEmail: text(f, "parentEmail")?.toLowerCase() ?? null,
    motherName: text(f, "motherName"),
    motherPhone: text(f, "motherPhone"),
    previousSchool: text(f, "previousSchool"),
    note: text(f, "note"),
  };
}

export async function saveStudent(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const id = num(f, "id");
    const { user, schoolId, sessionId } = await guard(id ? "edit_students" : "manage_admissions");
    const data = studentData(f);
    const parsed = studentSchema.safeParse(data);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    if (data.parentEmail && !z.string().email().safeParse(data.parentEmail).success) return fail("Enter a valid parent email, or leave it empty.");
    if (data.parentEmail && data.parentEmail === data.email) return fail("The parent email must be different from the student\u2019s own email.");
    const sectionId = num(f, "sectionId");
    if (sectionId && !(await db.section.count({ where: { id: sectionId, schoolClass: { schoolId } } }))) return fail("Pick a class section from this school.");
    const subjectIds = f.getAll("subjectIds").map(Number).filter(Boolean);

    if (id) {
      await studentInSchool(id, schoolId);
      await db.student.update({ where: { id }, data: { ...data, sectionId } });
      await db.studentSubject.deleteMany({ where: { studentId: id } });
      await db.studentSubject.createMany({ data: subjectIds.map((subjectId) => ({ studentId: id, subjectId })), skipDuplicates: true });
      await audit(user, "update", "Student", id);
      revalidatePath("/portal/students");
      return done("Student saved.");
    }

    const created = await db.student.create({
      data: {
        ...data,
        schoolId,
        sessionId: num(f, "sessionId") ?? sessionId,
        sectionId,
        status: "ACTIVE",
        admissionDate: day(f, "admissionDate") ?? new Date(),
        admissionNumber: await nextNumber(schoolId, "lastAdmissionNo"),
        enrollmentNumber: await nextNumber(schoolId, "lastEnrollmentNo"),
        subjects: { create: subjectIds.map((subjectId) => ({ subjectId })) },
      },
    });
    await audit(user, "create", "Student", created.id);
    redirect(`/portal/students/${created.id}`);
  });
}

export async function setStudentStatus(f: FormData) {
  const { user, schoolId } = await guard("edit_students");
  const id = num(f, "id");
  const status = String(f.get("status")) as StudentStatus;
  if (!id || !["ACTIVE", "INACTIVE", "GRADUATED", "TRANSFERRED", "PENDING"].includes(status)) return;
  const s = await studentInSchool(id, schoolId);
  const numbers =
    status === "ACTIVE" && !s.admissionNumber
      ? { admissionNumber: await nextNumber(schoolId, "lastAdmissionNo"), enrollmentNumber: await nextNumber(schoolId, "lastEnrollmentNo"), admissionDate: s.admissionDate ?? new Date() }
      : {};
  await db.student.update({ where: { id }, data: { status, ...numbers } });
  await audit(user, "status", "Student", id, status);
  revalidatePath("/portal", "layout");
}

/** Creates (or links) a login for a student or their parent. */
export async function createStudentLogin(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { user, schoolId } = await guard("edit_students");
    const id = num(f, "id");
    const kind = f.get("kind") === "parent" ? "parent" : "student";
    const email = text(f, "email")?.toLowerCase();
    const password = String(f.get("password") ?? "");
    if (!id || !email || !z.string().email().safeParse(email).success) return fail("Enter a valid email address.");
    const s = await studentInSchool(id, schoolId);
    const role: UserRole = kind === "parent" ? "PARENT" : "STUDENT";
    let account = await db.user.findUnique({ where: { email } });
    if (account && account.role !== role) return fail(`That email already belongs to a ${account.role.toLowerCase().replace("_", " ")} account.`);
    if (!account) {
      if (password.length < 8) return fail("Choose a password of at least 8 characters.");
      account = await db.user.create({
        data: { email, role, name: kind === "parent" ? (s.fatherName ?? s.motherName ?? `Parent of ${s.name}`) : s.name, passwordHash: await hashPassword(password) },
      });
    }
    // Link every record of this person (same name and date of birth) so past sessions show up too.
    const same = { schoolId, name: s.name, dob: s.dob };
    await db.student.updateMany({ where: s.dob ? same : { id }, data: kind === "parent" ? { parentUserId: account.id } : { userId: account.id } });
    await audit(user, "create-login", "Student", id, `${kind}:${email}`);
    revalidatePath(`/portal/students/${id}`);
    return done(`${kind === "parent" ? "Parent" : "Student"} login is ready for ${email}.`);
  });
}

// ───────── Staff ─────────

export async function saveStaff(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const user = await requireAdmin();
    const { schoolId } = await workContext(user);
    const id = num(f, "id");
    const name = text(f, "name");
    if (!name) return fail("Enter the staff member's name.");
    const staffRoleId = num(f, "staffRoleId");
    if (staffRoleId && !(await db.staffRole.count({ where: { id: staffRoleId, schoolId } }))) return fail("Pick a role from this school.");
    const data = {
      name,
      email: text(f, "email")?.toLowerCase() ?? null,
      phone: text(f, "phone"),
      designation: text(f, "designation"),
      qualification: text(f, "qualification"),
      joiningDate: day(f, "joiningDate"),
      staffRoleId,
      isActive: f.get("isActive") !== "off",
    };
    if (id) {
      if (!(await db.staff.count({ where: { id, schoolId } }))) return fail("That staff member is not in this school.");
      await db.staff.update({ where: { id }, data });
    } else {
      await db.staff.create({ data: { ...data, schoolId } });
    }
    await audit(user, id ? "update" : "create", "Staff", id ?? undefined, name);
    revalidatePath("/portal/staff");
    return done("Staff member saved.");
  });
}

// ───────── Classes, sections, subjects, timetable ─────────

export async function addClass(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { schoolId } = await guard("manage_classes");
    const label = text(f, "label");
    if (!label) return fail("Enter a class name.");
    await db.schoolClass.create({ data: { schoolId, label, sort: 50, sections: { create: { label: "A" } } } });
    revalidatePath("/portal/classes");
    return done(`Class ${label} added with section A.`);
  });
}

export async function addSection(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { schoolId } = await guard("manage_classes");
    const classId = num(f, "classId");
    const label = text(f, "label");
    if (!classId || !label || !(await db.schoolClass.count({ where: { id: classId, schoolId } }))) return fail("Enter a section name.");
    await db.section.create({ data: { classId, label } });
    revalidatePath("/portal/classes");
    return done(`Section ${label} added.`);
  });
}

export async function addSubject(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { schoolId, sessionId } = await guard("add_subjects");
    const classId = num(f, "classId");
    const label = text(f, "label");
    if (!classId || !label || !(await db.schoolClass.count({ where: { id: classId, schoolId } }))) return fail("Enter a subject name.");
    await db.subject.create({ data: { classId, label, code: text(f, "code")?.toUpperCase() ?? null, type: "Theory", sessionId } });
    revalidatePath("/portal/classes");
    return done(`${label} added.`);
  });
}

export async function assignTeacher(f: FormData) {
  const { schoolId } = await guard("edit_subjects");
  const subjectId = num(f, "subjectId");
  const staffId = num(f, "staffId");
  if (!subjectId || !(await db.subject.count({ where: { id: subjectId, schoolClass: { schoolId } } }))) return;
  await db.teacherSubject.deleteMany({ where: { subjectId } });
  if (staffId && (await db.staff.count({ where: { id: staffId, schoolId } }))) await db.teacherSubject.create({ data: { subjectId, staffId } });
  revalidatePath("/portal/classes");
}

export async function addRoutine(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { schoolId } = await guard("add_timetable");
    const sectionId = num(f, "sectionId");
    const subjectId = num(f, "subjectId");
    const d = num(f, "day");
    const startTime = text(f, "startTime");
    const endTime = text(f, "endTime");
    if (!sectionId || !subjectId || !d || !startTime || !endTime) return fail("Fill in the section, subject, day and times.");
    if (endTime <= startTime) return fail("The end time must be after the start time.");
    if (!(await db.section.count({ where: { id: sectionId, schoolClass: { schoolId } } }))) return fail("Pick a section from this school.");
    await db.routine.create({ data: { sectionId, subjectId, day: d, startTime, endTime, room: text(f, "room"), staffId: num(f, "staffId") } });
    revalidatePath("/portal/timetable");
    return done("Timetable slot added.");
  });
}

export async function deleteRoutine(f: FormData) {
  const { schoolId } = await guard("delete_timetable");
  const id = num(f, "id");
  if (id) await db.routine.deleteMany({ where: { id, section: { schoolClass: { schoolId } } } });
  revalidatePath("/portal/timetable");
}

// ───────── Attendance ─────────

export async function saveAttendance(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { user, schoolId } = await guard("add_attendance");
    const date = day(f, "date");
    const sectionId = num(f, "sectionId");
    if (!date || !sectionId) return fail("Pick a section and a date.");
    if (date > new Date()) return fail("Attendance cannot be taken for a future date.");
    const students = await db.student.findMany({ where: { schoolId, sectionId, status: "ACTIVE" }, select: { id: true } });
    let saved = 0;
    for (const s of students) {
      const status = String(f.get(`s-${s.id}`) ?? "") as AttendanceStatus;
      if (!["PRESENT", "ABSENT", "LATE", "EXCUSED"].includes(status)) continue;
      const existing = await db.attendance.findFirst({ where: { studentId: s.id, date, subjectId: null } });
      if (existing) await db.attendance.update({ where: { id: existing.id }, data: { status } });
      else await db.attendance.create({ data: { studentId: s.id, date, status } });
      saved++;
    }
    await audit(user, "attendance", "Section", sectionId, `${date.toISOString().slice(0, 10)}: ${saved}`);
    revalidatePath("/portal/attendance");
    return done(`Attendance saved for ${saved} student${saved === 1 ? "" : "s"}.`);
  });
}

// ───────── Fees and invoices ─────────

export async function createInvoice(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { user, schoolId } = await guard("add_invoices");
    const studentId = num(f, "studentId");
    const label = text(f, "label");
    const amount = Number(f.get("amount"));
    const discount = Number(f.get("discount") || 0);
    if (!studentId || !label) return fail("Pick a student and enter what the invoice is for.");
    if (!(amount > 0)) return fail("Enter an amount greater than zero.");
    if (discount < 0 || discount >= amount) return fail("The discount must be less than the amount.");
    await studentInSchool(studentId, schoolId);
    const invoice = await db.invoice.create({
      data: { studentId, label, description: text(f, "description"), amount, discount, dateIssued: new Date(), dueDate: day(f, "dueDate"), number: await nextNumber(schoolId, "lastInvoiceNo") },
    });
    await audit(user, "create", "Invoice", invoice.id, `${label} ${amount}`);
    // Give the invoice its pay link straight away so the email can carry it.
    await ensurePayToken(invoice.id);
    notifyInvoiceIssued(invoice.id);
    redirect(`/portal/invoices/${invoice.id}`);
  });
}

export async function recordPayment(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { user, schoolId } = await guard("add_invoices");
    const invoiceId = num(f, "invoiceId");
    const amount = Number(f.get("amount"));
    const invoice = invoiceId ? await db.invoice.findFirst({ where: { id: invoiceId, student: { schoolId } }, include: { payments: true } }) : null;
    if (!invoice) return fail("Invoice not found.");
    if (invoice.status === "CANCELLED") return fail("This invoice was cancelled.");
    const due = Number(invoice.amount) - Number(invoice.discount) - invoice.payments.reduce((t, p) => t + Number(p.amount), 0);
    if (!(amount > 0)) return fail("Enter the amount received.");
    if (amount > due + 0.001) return fail(`Only ${due.toFixed(2)} is still due on this invoice.`);
    const [payment] = await db.$transaction([
      db.payment.create({
        data: { invoiceId: invoice.id, studentId: invoice.studentId, amount, method: text(f, "method") ?? "Cash", transactionId: text(f, "transactionId"), note: text(f, "note"), receiptNumber: await nextNumber(schoolId, "lastReceiptNo") },
      }),
      db.invoice.update({ where: { id: invoice.id }, data: { status: amount >= due - 0.001 ? "PAID" : "PARTIAL" } }),
    ]);
    await audit(user, "payment", "Invoice", invoice.id, String(amount));
    notifyPaymentReceived(payment.id);
    revalidatePath(`/portal/invoices/${invoice.id}`);
    return done("Payment recorded.");
  });
}

export async function cancelInvoice(f: FormData) {
  const { user, schoolId } = await guard("delete_invoices");
  const id = num(f, "id");
  const invoice = id ? await db.invoice.findFirst({ where: { id, student: { schoolId } }, include: { _count: { select: { payments: true } } } }) : null;
  if (!invoice || invoice._count.payments > 0) return;
  await db.invoice.update({ where: { id: invoice.id }, data: { status: "CANCELLED" } });
  await audit(user, "cancel", "Invoice", invoice.id);
  revalidatePath("/portal/invoices");
}

// ───────── Exams ─────────

export async function createExam(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { schoolId } = await guard("add_exams");
    const label = text(f, "label");
    if (!label) return fail("Enter the exam name.");
    const exam = await db.exam.create({ data: { schoolId, label, startDate: day(f, "startDate"), endDate: day(f, "endDate") } });
    redirect(`/portal/exams/${exam.id}`);
  });
}

export async function addPaper(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { schoolId } = await guard("edit_exams");
    const examId = num(f, "examId");
    const subjectId = num(f, "subjectId");
    if (!examId || !subjectId || !(await db.exam.count({ where: { id: examId, schoolId } }))) return fail("Pick a subject.");
    const subject = await db.subject.findFirst({ where: { id: subjectId, schoolClass: { schoolId } } });
    if (!subject) return fail("Pick a subject from this school.");
    const maxMarks = num(f, "maxMarks") ?? 100;
    await db.examPaper.create({ data: { examId, subjectId, label: subject.code ? `${subject.code} ${subject.label}` : subject.label, date: day(f, "date"), maxMarks } });
    revalidatePath(`/portal/exams/${examId}`);
    return done("Paper added.");
  });
}

export async function saveMarks(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { user, schoolId } = await guard("add_exam_results");
    const paperId = num(f, "paperId");
    const paper = paperId ? await db.examPaper.findFirst({ where: { id: paperId, exam: { schoolId } } }) : null;
    if (!paper) return fail("Paper not found.");
    let saved = 0;
    for (const [key, raw] of f.entries()) {
      if (!key.startsWith("m-") || raw === "") continue;
      const studentId = Number(key.slice(2));
      const marks = Number(raw);
      if (!studentId || !Number.isFinite(marks)) continue;
      if (marks < 0 || marks > paper.maxMarks) return fail(`Marks must be between 0 and ${paper.maxMarks}.`);
      if (!(await db.student.count({ where: { id: studentId, schoolId } }))) continue;
      await db.examResult.upsert({ where: { paperId_studentId: { paperId: paper.id, studentId } }, create: { paperId: paper.id, studentId, marks }, update: { marks } });
      saved++;
    }
    await audit(user, "marks", "ExamPaper", paper.id, String(saved));
    revalidatePath(`/portal/exams/${paper.examId}`);
    return done(`Marks saved for ${saved} student${saved === 1 ? "" : "s"}.`);
  });
}

export async function toggleResults(f: FormData) {
  const { schoolId } = await guard("edit_exam_results");
  const id = num(f, "id");
  const exam = id ? await db.exam.findFirst({ where: { id, schoolId } }) : null;
  if (!exam) return;
  await db.exam.update({ where: { id: exam.id }, data: { resultsPublished: !exam.resultsPublished } });
  revalidatePath(`/portal/exams/${exam.id}`);
}

// ───────── Notices and inquiries ─────────

export async function createNotice(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const { schoolId } = await guard("add_notices");
    const title = text(f, "title");
    const body = text(f, "body");
    if (!title || !body) return fail("Enter a title and a message.");
    const audience = ["all", "students", "parents", "staff"].includes(String(f.get("audience"))) ? String(f.get("audience")) : "all";
    await db.notice.create({ data: { schoolId, title, body, audience } });
    revalidatePath("/portal/notices");
    return done("Notice published.");
  });
}

export async function toggleNotice(f: FormData) {
  const { schoolId } = await guard("edit_notices");
  const id = num(f, "id");
  const notice = id ? await db.notice.findFirst({ where: { id, schoolId } }) : null;
  if (notice) await db.notice.update({ where: { id: notice.id }, data: { isActive: !notice.isActive } });
  revalidatePath("/portal/notices");
}

export async function updateInquiry(f: FormData) {
  const { schoolId } = await guard("edit_inquiries");
  const id = num(f, "id");
  const status = String(f.get("status")) as InquiryStatus;
  if (!id || !["NEW", "IN_PROGRESS", "CLOSED"].includes(status)) return;
  await db.inquiry.updateMany({ where: { id, schoolId }, data: { status, note: text(f, "note") } });
  revalidatePath("/portal/inquiries");
}

// ───────── Accounts ─────────

const manageable = (actor: CurrentUser): UserRole[] =>
  actor.role === "SUPER_ADMIN" ? ["SUPER_ADMIN", "ADMIN", "STAFF", "TEACHER", "ACCOUNTANT", "STUDENT", "PARENT"] : ["STAFF", "TEACHER", "ACCOUNTANT", "STUDENT", "PARENT"];

export async function createUser(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const actor = await requireAdmin();
    const { schoolId } = await workContext(actor);
    const email = text(f, "email")?.toLowerCase();
    const name = text(f, "name");
    const role = String(f.get("role")) as UserRole;
    const password = String(f.get("password") ?? "");
    if (!name || !email || !z.string().email().safeParse(email).success) return fail("Enter a name and a valid email.");
    if (!manageable(actor).includes(role)) return fail("You cannot create that kind of account.");
    if (password.length < 8) return fail("Choose a password of at least 8 characters.");
    if (await db.user.count({ where: { email } })) return fail("An account with that email already exists.");
    const user = await db.user.create({ data: { email, name, role, passwordHash: await hashPassword(password) } });
    // Staff-type accounts need a staff profile so they are tied to this school.
    if (["ADMIN", "STAFF", "TEACHER", "ACCOUNTANT"].includes(role)) {
      const staffId = num(f, "staffId");
      const linked = staffId ? await db.staff.findFirst({ where: { id: staffId, schoolId, userId: null } }) : null;
      if (linked) await db.staff.update({ where: { id: linked.id }, data: { userId: user.id } });
      else await db.staff.create({ data: { schoolId, userId: user.id, name, email, staffRoleId: num(f, "staffRoleId") } });
    }
    await audit(actor, "create", "User", user.id, `${role}:${email}`);
    revalidatePath("/portal/users");
    return done(`Account created for ${email}.`);
  });
}

async function targetUser(actor: CurrentUser, id: string | null) {
  const target = id ? await db.user.findUnique({ where: { id } }) : null;
  if (!target || !manageable(actor).includes(target.role)) throw new Error("You cannot change that account.");
  if (actor.role !== "SUPER_ADMIN") {
    const { schoolId } = await workContext(actor);
    const mine = await db.user.count({ where: { id: target.id, OR: [{ staff: { some: { schoolId } } }, { students: { some: { schoolId } } }, { children: { some: { schoolId } } }] } });
    if (!mine) throw new Error("That account belongs to another school.");
  }
  return target;
}

export async function setUserActive(f: FormData) {
  const actor = await requireAdmin();
  const target = await targetUser(actor, text(f, "id"));
  if (target.id === actor.id) return;
  await db.user.update({ where: { id: target.id }, data: { isActive: f.get("active") === "1" } });
  await audit(actor, f.get("active") === "1" ? "activate" : "deactivate", "User", target.id);
  revalidatePath("/portal/users");
}

export async function resetPassword(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const actor = await requireAdmin();
    const target = await targetUser(actor, text(f, "id"));
    const password = String(f.get("password") ?? "");
    if (password.length < 8) return fail("Choose a password of at least 8 characters.");
    await db.user.update({ where: { id: target.id }, data: { passwordHash: await hashPassword(password), legacyHash: null } });
    await audit(actor, "reset-password", "User", target.id);
    return done(`Password updated for ${target.email}.`);
  });
}

// ───────── Online payment ─────────

/** Opens the pay page for an invoice. Students and parents can only open their own; staff need invoice access. */
export async function openPayPage(f: FormData) {
  const user = await requireUser();
  const id = num(f, "id");
  if (!id) return;
  let allowed = false;
  if (isStaff(user)) {
    const { schoolId } = await workContext(user);
    allowed = can(user, "view_invoices") && (await db.invoice.count({ where: { id, student: { schoolId } } })) > 0;
  } else {
    const mine = (await myStudents(user)).map((s) => s.id);
    allowed = (await db.invoice.count({ where: { id, studentId: { in: mine } } })) > 0;
  }
  if (!allowed) return;
  redirect(`/pay/${await ensurePayToken(id)}`);
}

/** Creates the shareable pay link for an invoice so the office can send it to the family. */
export async function createPayLink(f: FormData) {
  const { schoolId } = await guard("view_invoices");
  const id = num(f, "id");
  if (!id || !(await db.invoice.count({ where: { id, student: { schoolId } } }))) return;
  await ensurePayToken(id);
  revalidatePath(`/portal/invoices/${id}`);
}
