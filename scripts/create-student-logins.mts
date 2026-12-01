/**
 * Creates portal logins for students in bulk, for every school. Same rules as the portal screen
 * (Students → Student logins): one login per email, no password set, shared emails skipped.
 * Safe to run more than once.
 *
 *   node --env-file=.env --import tsx scripts/create-student-logins.mts            (shows what would happen)
 *   node --env-file=.env --import tsx scripts/create-student-logins.mts --apply    (creates the logins)
 *   add --all to include inactive and graduated students
 */
import { db } from "../src/lib/db";
import { createStudentLogins, studentLoginPlan } from "../src/lib/student-logins";

const apply = process.argv.includes("--apply");
const all = process.argv.includes("--all");

for (const school of await db.school.findMany({ orderBy: { id: "asc" } })) {
  const plan = await studentLoginPlan(school.id, all);
  console.log(`${school.name}: ${plan.withLogin} with a login, ${plan.ready.length} ready, ${plan.skipped.length} skipped (shared or taken email), ${plan.noEmail.length} without a valid email`);
  if (apply) {
    const r = await createStudentLogins(school.id, all);
    console.log(`  created ${r.created}, linked ${r.linked} to existing accounts`);
  }
}
if (!apply) console.log("Nothing was changed. Add --apply to create the logins.");
await db.$disconnect();
