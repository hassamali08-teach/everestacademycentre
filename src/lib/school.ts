import "server-only";
import { cookies } from "next/headers";
import { activeSchoolId, type CurrentUser } from "./auth";
import { db } from "./db";

const TERM_COOKIE = "everest_term";

/** School and academic session the staff member is currently working in. */
export async function workContext(user: CurrentUser) {
  const schoolId = await activeSchoolId(user);
  const sessions = await db.academicSession.findMany({ orderBy: { startDate: "desc" } });
  const picked = Number((await cookies()).get(TERM_COOKIE)?.value);
  const session = sessions.find((s) => s.id === picked) ?? sessions.find((s) => s.isCurrent) ?? sessions[0];
  return { schoolId, sessions, session, sessionId: session?.id ?? 0 };
}

export async function setTerm(id: number) {
  (await cookies()).set(TERM_COOKIE, String(id), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
}

/** Student records the signed-in student or parent is allowed to see. */
export async function myStudents(user: CurrentUser) {
  const where = user.role === "PARENT" ? { parentUserId: user.id } : { userId: user.id };
  return db.student.findMany({
    where,
    orderBy: [{ session: { startDate: "desc" } }, { name: "asc" }],
    include: { session: true, section: { include: { schoolClass: true } }, school: true },
  });
}

export { nextNumber } from "./numbers";

export const DAYS = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
