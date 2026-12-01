/**
 * Creates portal logins in bulk, for every school. Same rules as the portal screen
 * (Students → Student & parent logins): one login per email, no password set, problem emails skipped.
 * Safe to run more than once.
 *
 *   node --env-file=.env --conditions=react-server --import tsx scripts/create-student-logins.mts   (shows what would happen)
 *   add --apply     to create the logins
 *   add --parents   to work on parent logins instead of student logins
 *   add --all       to include inactive and graduated students
 */
import { db } from "../src/lib/db";
import { createParentLogins, createStudentLogins, parentLoginPlan, studentLoginPlan } from "../src/lib/student-logins";

const apply = process.argv.includes("--apply");
const all = process.argv.includes("--all");
const parents = process.argv.includes("--parents");

for (const school of await db.school.findMany({ orderBy: { id: "asc" } })) {
  if (parents) {
    const plan = await parentLoginPlan(school.id, all);
    console.log(`${school.name}: ${plan.withLogin} parents with a login, ${plan.ready.length} ready, ${plan.skipped.length} skipped, ${plan.missing} students without a parent email`);
  } else {
    const plan = await studentLoginPlan(school.id, all);
    console.log(`${school.name}: ${plan.withLogin} with a login, ${plan.ready.length} ready, ${plan.skipped.length} skipped (shared or taken email), ${plan.noEmail.length} without a valid email`);
  }
  if (apply) {
    const r = parents ? await createParentLogins(school.id, all) : await createStudentLogins(school.id, all);
    console.log(`  created ${r.created}, linked ${r.linked} to existing accounts`);
  }
}
if (!apply) console.log("Nothing was changed. Add --apply to create the logins.");
await db.$disconnect();
