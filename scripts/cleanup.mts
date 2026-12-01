// One-off tidy-up after the first import: remove the duplicated code from subject names
// and delete the test application created while checking the registration form.
import { PrismaClient } from "@prisma/client";
import { cleanLabel } from "./label";

const db = new PrismaClient();
let changed = 0;
for (const s of await db.subject.findMany({ where: { code: { not: null } } })) {
  const label = cleanLabel(s.label, s.code);
  if (label !== s.label) {
    await db.subject.update({ where: { id: s.id }, data: { label } });
    changed++;
  }
}
const test = await db.student.deleteMany({ where: { email: "test.applicant@example.com", name: "Test Applicant" } });
const sample = await db.subject.findMany({ take: 4, where: { code: { not: null } }, select: { code: true, label: true } });
console.log({ subjectNamesCleaned: changed, testApplicationsRemoved: test.count, sample });
await db.$disconnect();
