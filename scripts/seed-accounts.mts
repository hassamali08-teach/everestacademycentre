/**
 * Creates the owner (super admin) account and one demo account per role, and writes the
 * sign-in details to .portal-credentials.txt (ignored by git). Safe to run again: existing
 * accounts are left alone and are not listed in the file.
 *
 *   npx tsx scripts/seed-accounts.mts
 */
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { PrismaClient, type UserRole } from "@prisma/client";

const db = new PrismaClient();
const lines: string[] = [];
const password = () => randomBytes(9).toString("base64url");

async function account(email: string, name: string, role: UserRole) {
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) return existing;
  const plain = password();
  const user = await db.user.create({ data: { email, name, role, passwordHash: await bcrypt.hash(plain, 12) } });
  lines.push(`${role.padEnd(12)} ${email.padEnd(40)} ${plain}`);
  return user;
}

const school = (await db.school.findFirst({ where: { name: { contains: "Everest" } } })) ?? (await db.school.findFirstOrThrow());
const session = (await db.academicSession.findFirst({ where: { isCurrent: true } })) ?? (await db.academicSession.findFirstOrThrow());

await account("owner@everestacademycentre.com", "Site Owner", "SUPER_ADMIN");

// Demo teacher with two Grade 12 subjects.
const teacher = await account("demo.teacher@everestacademycentre.com", "Demo Teacher", "TEACHER");
const teacherRole = await db.staffRole.findFirst({ where: { schoolId: school.id, name: { contains: "Teacher", mode: "insensitive" } } });
const staff =
  (await db.staff.findFirst({ where: { userId: teacher.id } })) ??
  (await db.staff.create({ data: { schoolId: school.id, userId: teacher.id, name: "Demo Teacher", email: teacher.email, designation: "Demo account", staffRoleId: teacherRole?.id } }));
const grade12 = await db.schoolClass.findFirst({ where: { schoolId: school.id, label: "12th" }, include: { sections: true, subjects: { take: 3, orderBy: { code: "asc" } } } });
if (grade12) await db.teacherSubject.createMany({ data: grade12.subjects.slice(0, 2).map((s) => ({ staffId: staff.id, subjectId: s.id })), skipDuplicates: true });

// Demo student with a parent, courses, a timetable slot and one open invoice.
const student = await account("demo.student@everestacademycentre.com", "Demo Student", "STUDENT");
const parent = await account("demo.parent@everestacademycentre.com", "Demo Parent", "PARENT");
if (grade12 && !(await db.student.count({ where: { userId: student.id } }))) {
  const section = grade12.sections.find((s) => /part/i.test(s.label)) ?? grade12.sections[0];
  const record = await db.student.create({
    data: {
      schoolId: school.id,
      sessionId: session.id,
      sectionId: section?.id,
      userId: student.id,
      parentUserId: parent.id,
      name: "Demo Student",
      email: student.email,
      status: "ACTIVE",
      studentType: "Part-time",
      admissionDate: new Date(),
      admissionNumber: "DEMO-0001",
      enrollmentNumber: "DEMO-0001",
      fatherName: "Demo Parent",
      note: "Demo record for testing the portal. Safe to delete.",
      subjects: { create: grade12.subjects.map((s) => ({ subjectId: s.id })) },
    },
  });
  await db.invoice.create({ data: { studentId: record.id, number: "DEMO-INV-1", label: "Course fee (demo)", amount: 600, dateIssued: new Date() } });
  if (section && grade12.subjects[0]) await db.routine.create({ data: { sectionId: section.id, subjectId: grade12.subjects[0].id, staffId: staff.id, day: 2, startTime: "17:00", endTime: "18:00" } });
}

if (lines.length) {
  writeFileSync(
    ".portal-credentials.txt",
    ["Everest portal sign-in details. Keep this file private and change the passwords after first sign-in.", "", "ROLE         EMAIL                                    PASSWORD", ...lines, ""].join("\n"),
  );
  console.log(`Created ${lines.length} account(s). Sign-in details written to .portal-credentials.txt`);
} else console.log("All accounts already exist; nothing created.");
await db.$disconnect();
