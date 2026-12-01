import { ActionForm } from "@/components/portal/form";
import { Card, Empty, PageTitle } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { saveAttendance } from "../actions";

export const metadata = { title: "Attendance" };
const OPTIONS = [
  ["PRESENT", "Present", "peer-checked:bg-emerald-600 peer-checked:text-white peer-checked:border-emerald-600"],
  ["ABSENT", "Absent", "peer-checked:bg-red-600 peer-checked:text-white peer-checked:border-red-600"],
  ["LATE", "Late", "peer-checked:bg-amber-500 peer-checked:text-white peer-checked:border-amber-500"],
  ["EXCUSED", "Excused", "peer-checked:bg-sky-600 peer-checked:text-white peer-checked:border-sky-600"],
] as const;

export default async function Attendance({ searchParams }: PageProps<"/portal/attendance">) {
  const user = await requireStaff("view_attendance");
  const { schoolId, sessionId, session } = await workContext(user);
  const sp = await searchParams;
  const classes = await db.schoolClass.findMany({
    where: { schoolId },
    orderBy: [{ sort: "asc" }, { label: "asc" }],
    include: { sections: { orderBy: { label: "asc" }, include: { _count: { select: { students: { where: { sessionId, status: "ACTIVE" } } } } } } },
  });
  const sections = classes.flatMap((c) => c.sections.map((s) => ({ id: s.id, label: `${c.label} · ${s.label}`, count: s._count.students })));
  const sectionId = Number(sp.section) || sections.find((s) => s.count > 0)?.id || sections[0]?.id;
  const today = new Date().toISOString().slice(0, 10);
  const dateStr = typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) && sp.date <= today ? sp.date : today;
  const date = new Date(`${dateStr}T00:00:00Z`);
  const students = sectionId ? await db.student.findMany({ where: { schoolId, sessionId, sectionId, status: "ACTIVE" }, orderBy: { name: "asc" }, include: { attendance: { where: { date, subjectId: null } } } }) : [];
  const canTake = can(user, "add_attendance");
  const marked = students.filter((s) => s.attendance.length).length;

  return (
    <>
      <PageTitle title="Attendance" sub={`${session?.label ?? ""} · ${marked} of ${students.length} marked for this day`}>
        <form className="flex flex-wrap items-center gap-2">
          <select name="section" defaultValue={sectionId} aria-label="Section" className="p-input !w-auto">
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} ({s.count})
              </option>
            ))}
          </select>
          <input type="date" name="date" defaultValue={dateStr} max={today} aria-label="Date" className="p-input !w-auto" />
          <button className="p-btn-ghost">Show</button>
        </form>
      </PageTitle>

      <Card>
        {students.length ? (
          <ActionForm action={saveAttendance} key={`${sectionId}-${dateStr}`}>
            <input type="hidden" name="sectionId" value={sectionId} />
            <input type="hidden" name="date" value={dateStr} />
            <ul className="divide-y divide-line">
              {students.map((s) => {
                const current = s.attendance[0]?.status;
                return (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <span>
                      <span className="font-semibold text-navy-900">{s.name}</span>
                      <span className="block text-xs text-muted">{s.enrollmentNumber ?? ""}</span>
                    </span>
                    <span className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`Attendance for ${s.name}`}>
                      {OPTIONS.map(([value, label, tone]) => (
                        <label key={value} className="cursor-pointer">
                          <input type="radio" name={`s-${s.id}`} value={value} defaultChecked={current === value} disabled={!canTake} className="peer sr-only" />
                          <span className={`block rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-muted transition peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500 ${tone}`}>{label}</span>
                        </label>
                      ))}
                    </span>
                  </li>
                );
              })}
            </ul>
            {canTake && (
              <div className="flex justify-end border-t border-line bg-ice/50 p-4">
                <Submit>Save attendance</Submit>
              </div>
            )}
          </ActionForm>
        ) : (
          <Empty title="No active students in this section" hint="Pick another section, or switch the session at the top right." />
        )}
      </Card>
    </>
  );
}
