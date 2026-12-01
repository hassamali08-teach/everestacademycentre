import "server-only";
import { db } from "./db";

/** Classes of a school with their sections and subjects, for form dropdowns. */
export async function classOptions(schoolId: number) {
  const classes = await db.schoolClass.findMany({
    where: { schoolId },
    orderBy: [{ sort: "asc" }, { label: "asc" }],
    include: { sections: { orderBy: { label: "asc" } }, subjects: { orderBy: [{ code: "asc" }, { label: "asc" }] } },
  });
  return classes.map((c) => ({
    id: c.id,
    label: c.label,
    sections: c.sections.map((s) => ({ id: s.id, label: s.label })),
    subjects: c.subjects.map((s) => ({ id: s.id, label: s.label, code: s.code })),
  }));
}
