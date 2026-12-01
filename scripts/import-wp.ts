/**
 * One-off migration: copies the school data out of the old WordPress "School Management"
 * plugin (wp_wlsm_* tables) into the new database.
 *
 *   npx tsx scripts/import-wp.ts           refuses to run if students already exist
 *   npx tsx scripts/import-wp.ts --reset   wipes the school tables first, then imports
 *
 * Rows are read over SSH straight from MySQL on the VPS and never written to disk here.
 */
import { execFileSync } from "node:child_process";
import { PrismaClient, type UserRole } from "@prisma/client";
import { cleanLabel } from "./label";

const HOST = "averroes-vps";
const MYSQL = "mysql --defaults-extra-file=/root/everest-migration/.my.cnf everestacademycentre --batch --default-character-set=utf8mb4 -e";
const db = new PrismaClient();

type Row = Record<string, string | null>;

function unescape(v: string): string | null {
  if (v === "NULL") return null;
  return v.replace(/\\([ntr0\\])/g, (_, c: string) => ({ n: "\n", t: "\t", r: "\r", "0": "", "\\": "\\" })[c] ?? c);
}

function read(sql: string): Row[] {
  const out = execFileSync("ssh", [HOST, `${MYSQL} ${JSON.stringify(sql)}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const lines = out.split("\n").filter((l) => l.length);
  if (!lines.length) return [];
  const head = lines[0].split("\t");
  return lines.slice(1).map((l) => {
    const cells = l.split("\t");
    return Object.fromEntries(head.map((h, i) => [h, unescape(cells[i] ?? "NULL")]));
  });
}

const int = (v: string | null) => (v == null || v === "" ? null : Number(v));
const str = (v: string | null) => {
  const t = v?.trim();
  return t ? t : null;
};
const date = (v: string | null) => {
  if (!v || v.startsWith("0000")) return null;
  const d = new Date(`${v.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
};
const phpList = (v: string | null) => (v ? [...v.matchAll(/s:\d+:"([^"]*)"/g)].map((m) => m[1]) : []);

async function main() {
  const reset = process.argv.includes("--reset");
  if ((await db.student.count()) > 0 && !reset) throw new Error("Students already exist. Re-run with --reset to wipe and import again.");
  if (reset) {
    await db.$executeRawUnsafe(
      `TRUNCATE "AuditLog","Inquiry","Event","Notice","StudyMaterial","Homework","ExamResult","ExamPaper","Exam","Attendance","Routine","Expense","Payment","Invoice","StudentFee","FeeType","Document","StudentSubject","Student","TeacherSubject","Staff","StaffRole","Subject","Section","SchoolClass","AcademicSession","School","User" RESTART IDENTITY CASCADE`,
    );
  }

  // ── Schools ──
  const schools = read("select * from wp_wlsm_schools");
  for (const s of schools) {
    await db.school.create({
      data: {
        id: int(s.ID)!,
        name: s.label!,
        phone: str(s.phone),
        email: str(s.email),
        address: str(s.address),
        isActive: s.is_active === "1",
        admissionPrefix: s.admission_prefix ?? "",
        enrollmentPrefix: s.enrollment_prefix ?? "",
        numberPadding: int(s.admission_padding) || 6,
        lastAdmissionNo: int(s.last_admission_count) ?? 0,
        lastEnrollmentNo: int(s.last_enrollment_count) ?? 0,
        lastInvoiceNo: int(s.last_invoice_count) ?? 0,
        lastReceiptNo: int(s.last_payment_count) ?? 0,
      },
    });
  }
  const schoolIds = new Set(schools.map((s) => int(s.ID)!));

  // ── Sessions ──
  const today = new Date();
  const sessions = read("select * from wp_wlsm_sessions");
  const sessionRows = sessions.map((s) => ({ id: int(s.ID)!, label: s.label!, startDate: date(s.start_date) ?? today, endDate: date(s.end_date) ?? today }));
  const running = sessionRows.filter((s) => s.startDate <= today && s.endDate >= today).sort((a, b) => +a.endDate - +b.endDate)[0];
  const current = running ?? [...sessionRows].sort((a, b) => +b.startDate - +a.startDate)[0];
  await db.academicSession.createMany({ data: sessionRows.map((s) => ({ ...s, isCurrent: s.id === current?.id })) });
  const sessionIds = new Set(sessionRows.map((s) => s.id));

  // ── Classes (one per school) and sections ──
  const classLabels = new Map(read("select ID,label from wp_wlsm_classes").map((c) => [c.ID, c.label!]));
  const classSchools = read("select * from wp_wlsm_class_school").filter((c) => schoolIds.has(int(c.school_id)!));
  const order = ["9th", "10th", "11th", "12th", "ESL"];
  await db.schoolClass.createMany({
    data: classSchools.map((c) => {
      const label = classLabels.get(c.class_id) ?? `Class ${c.class_id}`;
      return { id: int(c.ID)!, schoolId: int(c.school_id)!, label, sort: order.indexOf(label) === -1 ? 99 : order.indexOf(label) };
    }),
  });
  const classIds = new Set(classSchools.map((c) => int(c.ID)!));
  const classSchool = new Map(classSchools.map((c) => [int(c.ID)!, int(c.school_id)!]));

  const sections = read("select * from wp_wlsm_sections").filter((s) => classIds.has(int(s.class_school_id)!));
  await db.section.createMany({ data: sections.map((s) => ({ id: int(s.ID)!, classId: int(s.class_school_id)!, label: s.label! })) });
  const sectionClass = new Map(sections.map((s) => [int(s.ID)!, int(s.class_school_id)!]));

  // ── Subjects ──
  const subjects = read("select * from wp_wlsm_subjects").filter((s) => classIds.has(int(s.class_school_id)!));
  await db.subject.createMany({
    data: subjects.map((s) => ({
      id: int(s.ID)!,
      classId: int(s.class_school_id)!,
      sessionId: sessionIds.has(int(s.session_id) ?? -1) ? int(s.session_id) : null,
      label: cleanLabel(s.label!, str(s.code)),
      code: str(s.code),
      type: str(s.type),
    })),
  });
  const subjectIds = new Set(subjects.map((s) => int(s.ID)!));

  // ── Roles ──
  const roles = read("select * from wp_wlsm_roles").filter((r) => schoolIds.has(int(r.school_id)!));
  await db.staffRole.createMany({ data: roles.map((r) => ({ id: int(r.ID)!, schoolId: int(r.school_id)!, name: r.name!, permissions: phpList(r.permissions) })) });
  const roleName = new Map(roles.map((r) => [int(r.ID)!, r.name!.toLowerCase()]));

  // ── Users ──
  const wpUsers = read(
    "select u.ID,u.user_email,u.user_pass,u.display_name,(select meta_value from wp_usermeta m where m.user_id=u.ID and m.meta_key='wp_capabilities' limit 1) caps from wp_users u",
  );
  const wpById = new Map(wpUsers.map((u) => [u.ID!, u]));
  const userIdByWp = new Map<string, string>();
  const ensureUser = async (wpId: string | null, role: UserRole, isActive: boolean, fallbackName?: string) => {
    if (!wpId) return null;
    if (userIdByWp.has(wpId)) return userIdByWp.get(wpId)!;
    const u = wpById.get(wpId);
    const email = u?.user_email?.trim().toLowerCase();
    if (!u || !email) return null;
    const existing = await db.user.findUnique({ where: { email } });
    const row =
      existing ??
      (await db.user.create({
        data: { email, name: str(u.display_name) ?? fallbackName ?? email, role, legacyHash: u.user_pass, legacyWpId: int(u.ID), isActive },
      }));
    userIdByWp.set(wpId, row.id);
    return row.id;
  };

  // ── Staff (wlsm_staff holds the login link, wlsm_admins the profile) ──
  const staffRows = read("select * from wp_wlsm_staff").filter((s) => schoolIds.has(int(s.school_id)!));
  const profiles = new Map(read("select * from wp_wlsm_admins").map((a) => [a.staff_id, a]));
  const adminToStaff = new Map<number, number>();
  for (const s of staffRows) {
    const p = profiles.get(s.ID);
    const rn = roleName.get(int(p?.role_id ?? null) ?? -1) ?? "";
    const role: UserRole = s.role === "admin" ? "ADMIN" : /teacher|tutor/.test(rn) ? "TEACHER" : "STAFF";
    const active = p ? p.is_active === "1" : true;
    const userId = await ensureUser(s.user_id, role, active, str(p?.name ?? null) ?? undefined);
    const name = str(p?.name ?? null) ?? str(wpById.get(s.user_id ?? "")?.display_name ?? null) ?? "Staff member";
    const created = await db.staff.create({
      data: {
        schoolId: int(s.school_id)!,
        userId,
        staffRoleId: roleName.has(int(p?.role_id ?? null) ?? -1) ? int(p!.role_id) : null,
        name,
        gender: str(p?.gender ?? null),
        dob: date(p?.dob ?? null),
        phone: str(p?.phone ?? null),
        email: str(p?.email ?? null),
        address: str(p?.address ?? null),
        designation: str(p?.designation ?? null) ?? (s.role === "admin" ? "Administrator" : null),
        qualification: str(p?.qualification ?? null),
        salary: p?.salary && Number(p.salary) > 0 ? p.salary : null,
        joiningDate: date(p?.joining_date ?? null),
        note: str(p?.note ?? null),
        isActive: active,
        legacyId: int(s.ID),
      },
    });
    if (p) adminToStaff.set(int(p.ID)!, created.id);
  }

  // WordPress administrators with no staff record come across switched off, for the owner to review.
  for (const u of wpUsers) if (u.caps?.includes('"administrator"')) await ensureUser(u.ID, "SUPER_ADMIN", false);

  const teacherSubjects = read("select admin_id,subject_id from wp_wlsm_admin_subject")
    .map((r) => ({ staffId: adminToStaff.get(int(r.admin_id)!), subjectId: int(r.subject_id)! }))
    .filter((r): r is { staffId: number; subjectId: number } => !!r.staffId && subjectIds.has(r.subjectId));
  await db.teacherSubject.createMany({ data: teacherSubjects, skipDuplicates: true });

  // ── Students ──
  const students = read("select * from wp_wlsm_student_records");
  const studentIds = new Set<number>();
  let skipped = 0;
  for (const s of students) {
    const sectionId = int(s.section_id);
    const classId = sectionId ? sectionClass.get(sectionId) : undefined;
    const schoolId = classId ? classSchool.get(classId) : undefined;
    const sessionId = int(s.session_id);
    if (!schoolId || !sessionId || !sessionIds.has(sessionId)) {
      skipped++;
      continue;
    }
    const userId = await ensureUser(s.user_id, "STUDENT", true, s.name ?? undefined);
    const parentUserId = await ensureUser(s.parent_user_id, "PARENT", true, s.father_name ?? undefined);
    await db.student.create({
      data: {
        id: int(s.ID)!,
        legacyId: int(s.ID),
        schoolId,
        sessionId,
        sectionId,
        userId,
        parentUserId,
        status: s.is_active === "1" ? "ACTIVE" : "INACTIVE",
        enrollmentNumber: str(s.enrollment_number),
        admissionNumber: str(s.admission_number),
        rollNumber: str(s.roll_number),
        name: str(s.name) ?? "Unnamed student",
        gender: str(s.gender),
        dob: date(s.dob),
        phone: str(s.phone),
        email: str(s.email)?.toLowerCase() ?? null,
        address: str(s.address),
        city: str(s.city),
        state: str(s.state),
        country: str(s.country),
        admissionDate: date(s.admission_date),
        studentType: str(s.student_type),
        religion: str(s.religion),
        bloodGroup: str(s.blood_group),
        motherTongue: str(s.mother_tongue),
        idNumber: str(s.id_number),
        fatherName: str(s.father_name),
        fatherPhone: str(s.father_phone),
        fatherOccupation: str(s.father_occupation),
        motherName: str(s.mother_name),
        motherPhone: str(s.mother_phone),
        motherOccupation: str(s.mother_occupation),
        previousSchool: str(s.school_name),
        previousClass: str(s.school_class),
        heardFrom: str(s.survey),
        note: str(s.note),
        appliedOnline: s.from_front === "1",
        createdAt: s.created_at ? new Date(s.created_at.replace(" ", "T") + "Z") : undefined,
      },
    });
    studentIds.add(int(s.ID)!);
  }

  const studentSubjects = read("select student_id,subject_id from wp_wlsm_students_subjects")
    .map((r) => ({ studentId: int(r.student_id)!, subjectId: int(r.subject_id)! }))
    .filter((r) => studentIds.has(r.studentId) && subjectIds.has(r.subjectId));
  await db.studentSubject.createMany({ data: studentSubjects, skipDuplicates: true });

  // ── Fees and invoices ──
  const fees = read("select * from wp_wlsm_fees").filter((f) => schoolIds.has(int(f.school_id)!));
  await db.feeType.createMany({
    data: fees.map((f) => ({
      schoolId: int(f.school_id)!,
      classId: null,
      label: f.label!,
      amount: f.amount ?? "0",
      period: f.period ?? "one-time",
      activeOnAdmission: f.active_on_admission === "1",
    })),
  });
  const studentFees = read("select * from wp_wlsm_student_fees").filter((f) => studentIds.has(int(f.student_record_id)!));
  await db.studentFee.createMany({
    data: studentFees.map((f) => ({ studentId: int(f.student_record_id)!, label: f.label!, amount: f.amount ?? "0", period: f.period ?? "one-time", sort: int(f.fee_order) ?? 0 })),
  });
  const invoices = read("select * from wp_wlsm_invoices").filter((i) => studentIds.has(int(i.student_record_id)!));
  const status = { paid: "PAID", unpaid: "UNPAID", partially_paid: "PARTIAL" } as const;
  await db.invoice.createMany({
    data: invoices.map((i) => ({
      id: int(i.ID)!,
      legacyId: int(i.ID),
      studentId: int(i.student_record_id)!,
      number: i.invoice_number ?? String(i.ID),
      label: i.label ?? "Invoice",
      description: str(i.description),
      amount: i.amount ?? "0",
      discount: i.discount ?? "0",
      dateIssued: date(i.date_issued) ?? today,
      dueDate: date(i.due_date),
      status: status[(i.status ?? "unpaid") as keyof typeof status] ?? "UNPAID",
    })),
  });

  // ── Timetable and exams ──
  const sectionIds = new Set(sections.map((s) => int(s.ID)!));
  const routines = read("select * from wp_wlsm_routines").filter((r) => sectionIds.has(int(r.section_id)!) && subjectIds.has(int(r.subject_id)!));
  await db.routine.createMany({
    data: routines.map((r) => ({
      sectionId: int(r.section_id)!,
      subjectId: int(r.subject_id)!,
      staffId: adminToStaff.get(int(r.admin_id) ?? -1) ?? null,
      day: int(r.day) ?? 1,
      startTime: (r.start_time ?? "00:00").slice(0, 5),
      endTime: (r.end_time ?? "00:00").slice(0, 5),
      room: str(r.room_number),
    })),
  });
  const exams = read("select * from wp_wlsm_exams").filter((e) => schoolIds.has(int(e.school_id)!));
  await db.exam.createMany({
    data: exams.map((e) => ({
      schoolId: int(e.school_id)!,
      label: e.label!,
      center: str(e.exam_center),
      startDate: date(e.start_date),
      endDate: date(e.end_date),
      resultsPublished: e.results_published === "1",
      isActive: e.is_active === "1",
    })),
  });

  // Keep auto-increment counters ahead of the imported ids.
  for (const t of ["School", "AcademicSession", "SchoolClass", "Section", "Subject", "StaffRole", "Student", "Invoice"]) {
    await db.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"${t}"','id'), COALESCE((SELECT MAX(id) FROM "${t}"), 1))`);
  }

  const counts = {
    schools: await db.school.count(),
    sessions: await db.academicSession.count(),
    classes: await db.schoolClass.count(),
    sections: await db.section.count(),
    subjects: await db.subject.count(),
    roles: await db.staffRole.count(),
    staff: await db.staff.count(),
    users: await db.user.count(),
    usersSwitchedOff: await db.user.count({ where: { isActive: false } }),
    students: await db.student.count(),
    studentsSkipped: skipped,
    studentSubjects: await db.studentSubject.count(),
    teacherSubjects: await db.teacherSubject.count(),
    feeTypes: await db.feeType.count(),
    studentFees: await db.studentFee.count(),
    invoices: await db.invoice.count(),
    timetableSlots: await db.routine.count(),
    exams: await db.exam.count(),
    currentSession: current?.label,
  };
  console.log(JSON.stringify(counts, null, 1));
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
