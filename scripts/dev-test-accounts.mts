/**
 * Development only: creates throwaway accounts for testing on a laptop and writes their sign-in
 * details to .dev-credentials.txt (ignored by git). Refuses to run against the live database.
 *
 *   node --env-file=.env --import tsx scripts/dev-test-accounts.mts
 */
import { createHash, randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { PrismaClient, type UserRole } from "@prisma/client";

if (!process.env.DATABASE_URL?.includes("everest_dev")) {
  console.error("Refusing to run: DATABASE_URL is not the development database (everest_dev).");
  process.exit(1);
}

const db = new PrismaClient();
const lines: string[] = [];

async function account(email: string, name: string, role: UserRole) {
  const plain = randomBytes(9).toString("base64url");
  const passwordHash = await bcrypt.hash(plain, 10);
  const user = await db.user.upsert({ where: { email }, create: { email, name, role, passwordHash }, update: { passwordHash, isActive: true, role } });
  lines.push(`${role.padEnd(12)} ${email.padEnd(34)} ${plain}`);
  return user;
}

const school = (await db.school.findFirst({ where: { name: { contains: "Everest" } } })) ?? (await db.school.findFirstOrThrow());
const session = (await db.academicSession.findFirst({ where: { isCurrent: true } })) ?? (await db.academicSession.findFirstOrThrow());
const subject = await db.subject.findFirstOrThrow({ where: { schoolClass: { schoolId: school.id }, code: { not: null } }, include: { schoolClass: { include: { sections: true } } } });

const admin = await account("dev-admin@example.test", "Dev Admin", "ADMIN");
if (!(await db.staff.count({ where: { userId: admin.id } }))) await db.staff.create({ data: { schoolId: school.id, userId: admin.id, name: admin.name, email: admin.email, designation: "Test administrator" } });

const teacher = await account("dev-teacher@example.test", "Dev Teacher", "TEACHER");
const teacherStaff = (await db.staff.findFirst({ where: { userId: teacher.id } })) ?? (await db.staff.create({ data: { schoolId: school.id, userId: teacher.id, name: teacher.name, email: teacher.email, designation: "Test teacher" } }));
await db.teacherSubject.upsert({ where: { staffId_subjectId: { staffId: teacherStaff.id, subjectId: subject.id } }, create: { staffId: teacherStaff.id, subjectId: subject.id }, update: {} });

const student = await account("dev-student@example.test", "Dev Student", "STUDENT");
const record =
  (await db.student.findFirst({ where: { userId: student.id } })) ??
  (await db.student.create({ data: { schoolId: school.id, sessionId: session.id, sectionId: subject.schoolClass.sections[0]?.id, userId: student.id, name: student.name, email: student.email, status: "ACTIVE", enrollmentNumber: "DEV-0001", dob: new Date("2008-05-14T00:00:00Z") } }));
await db.studentSubject.upsert({ where: { studentId_subjectId: { studentId: record.id, subjectId: subject.id } }, create: { studentId: record.id, subjectId: subject.id }, update: {} });

// A password-reset link for the student, so the reset page can be tried without a mail account.
const token = randomBytes(32).toString("base64url");
await db.passwordReset.deleteMany({ where: { userId: student.id } });
await db.passwordReset.create({ data: { userId: student.id, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + 3600_000) } });

writeFileSync(".dev-credentials.txt", ["Development test accounts (everest_dev only). Not valid on the live site.", "", "ROLE         EMAIL                              PASSWORD", ...lines, "", `Reset link for the student: /reset/${token}`, `Subject used: ${subject.code} (id ${subject.id}); student record id ${record.id}`, ""].join("\n"));
console.log(`Wrote .dev-credentials.txt (${lines.length} accounts). Subject ${subject.code}, student record ${record.id}.`);
await db.$disconnect();
