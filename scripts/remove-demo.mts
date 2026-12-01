/**
 * Removes the demo accounts and records created for testing, before the site goes live:
 * the demo teacher, student and parent logins, the demo student record with its invoice and
 * payment, the demo homework, and the demo timetable slot. The owner account is kept.
 *
 *   npx tsx scripts/remove-demo.mts
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const emails = ["demo.teacher@everestacademycentre.com", "demo.student@everestacademycentre.com", "demo.parent@everestacademycentre.com"];
const users = await db.user.findMany({ where: { email: { in: emails } } });
const userIds = users.map((u) => u.id);
const students = await db.student.findMany({ where: { OR: [{ userId: { in: userIds } }, { admissionNumber: "DEMO-0001" }] } });
const studentIds = students.map((s) => s.id);
const staff = await db.staff.findMany({ where: { userId: { in: userIds } } });
const staffIds = staff.map((s) => s.id);

const removed = {
  payments: (await db.payment.deleteMany({ where: { studentId: { in: studentIds } } })).count,
  invoices: (await db.invoice.deleteMany({ where: { studentId: { in: studentIds } } })).count,
  timetableSlots: (await db.routine.deleteMany({ where: { staffId: { in: staffIds } } })).count,
  homework: (await db.homework.deleteMany({ where: { title: { startsWith: "Demo:" } } })).count,
  students: (await db.student.deleteMany({ where: { id: { in: studentIds } } })).count,
  staff: (await db.staff.deleteMany({ where: { id: { in: staffIds } } })).count,
  users: (await db.user.deleteMany({ where: { id: { in: userIds } } })).count,
};

// Test payments used up receipt numbers. With no payments left, start receipts again from 1.
for (const school of await db.school.findMany()) {
  const payments = await db.payment.count({ where: { student: { schoolId: school.id } } });
  if (payments === 0 && school.lastReceiptNo > 0) await db.school.update({ where: { id: school.id }, data: { lastReceiptNo: 0 } });
  // A test application took one enrollment and admission number and was then deleted: give it back.
  const pad = (n: number) => String(n).padStart(school.numberPadding, "0");
  const data: { lastEnrollmentNo?: number; lastAdmissionNo?: number } = {};
  if (school.lastEnrollmentNo > 0 && !(await db.student.count({ where: { schoolId: school.id, enrollmentNumber: school.enrollmentPrefix + pad(school.lastEnrollmentNo) } }))) data.lastEnrollmentNo = school.lastEnrollmentNo - 1;
  if (school.lastAdmissionNo > 0 && !(await db.student.count({ where: { schoolId: school.id, admissionNumber: school.admissionPrefix + pad(school.lastAdmissionNo) } }))) data.lastAdmissionNo = school.lastAdmissionNo - 1;
  if (Object.keys(data).length) await db.school.update({ where: { id: school.id }, data });
}

const left = {
  users: await db.user.groupBy({ by: ["role", "isActive"], _count: true }),
  students: await db.student.count(),
  invoices: await db.invoice.count(),
  payments: await db.payment.count(),
  homework: await db.homework.count(),
  counters: await db.school.findMany({ select: { name: true, lastEnrollmentNo: true, lastAdmissionNo: true, lastInvoiceNo: true, lastReceiptNo: true } }),
};
console.log(JSON.stringify({ removed, left }, null, 1));
await db.$disconnect();
