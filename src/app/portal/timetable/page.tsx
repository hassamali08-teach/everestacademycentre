import { ActionForm } from "@/components/portal/form";
import { Card, Empty, PageTitle } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { TimetableGrid } from "@/components/portal/timetable";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { DAYS } from "@/lib/days";
import { workContext } from "@/lib/school";
import { addRoutine, deleteRoutine } from "../actions";

export const metadata = { title: "Timetable" };

export default async function Timetable({ searchParams }: PageProps<"/portal/timetable">) {
  const user = await requireStaff("view_timetable");
  const { schoolId } = await workContext(user);
  const classes = await db.schoolClass.findMany({ where: { schoolId }, orderBy: [{ sort: "asc" }, { label: "asc" }], include: { sections: { orderBy: { label: "asc" } }, subjects: { orderBy: { code: "asc" } } } });
  const sections = classes.flatMap((c) => c.sections.map((s) => ({ id: s.id, label: `${c.label} · ${s.label}`, classId: c.id })));
  const withSlots = await db.routine.groupBy({ by: ["sectionId"], where: { section: { schoolClass: { schoolId } } }, _count: true });
  const sectionId = Number((await searchParams).section) || withSlots[0]?.sectionId || sections[0]?.id;
  const section = sections.find((s) => s.id === sectionId);
  const [routines, staff] = await Promise.all([
    section ? db.routine.findMany({ where: { sectionId: section.id }, include: { subject: true, staff: true } }) : [],
    db.staff.findMany({ where: { schoolId, isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const subjects = classes.find((c) => c.id === section?.classId)?.subjects ?? [];
  const canDelete = can(user, "delete_timetable");

  return (
    <>
      <PageTitle title="Timetable" sub="Weekly class schedule for each section">
        <form className="flex items-center gap-2">
          <select name="section" defaultValue={sectionId} aria-label="Section" className="p-input !w-auto">
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
                {withSlots.some((w) => w.sectionId === s.id) ? " •" : ""}
              </option>
            ))}
          </select>
          <button className="p-btn-ghost">Show</button>
        </form>
      </PageTitle>

      <Card title={section?.label ?? "Timetable"}>
        {routines.length ? (
          <TimetableGrid
            slots={routines.map((r) => ({
              id: r.id,
              day: r.day,
              startTime: r.startTime,
              endTime: r.endTime,
              room: r.room,
              title: r.subject.code ?? r.subject.label,
              sub: [r.subject.code ? r.subject.label : null, r.staff?.name].filter(Boolean).join(" · "),
              action: canDelete && (
                <form action={deleteRoutine} className="mt-2">
                  <input type="hidden" name="id" value={r.id} />
                  <Submit className="text-xs font-semibold text-red-600 hover:underline" confirm="Remove this slot from the timetable?">
                    Remove
                  </Submit>
                </form>
              ),
            }))}
          />
        ) : (
          <Empty title="No timetable for this section yet" hint="Sections marked with a dot in the list already have a timetable." />
        )}
      </Card>

      {can(user, "add_timetable") && section && (
        <Card title="Add a slot" className="mt-6">
          <ActionForm action={addRoutine} className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-7">
            <input type="hidden" name="sectionId" value={section.id} />
            <select name="subjectId" required aria-label="Subject" className="p-input lg:col-span-2" defaultValue="">
              <option value="" disabled>
                Subject
              </option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code ? `${s.code} ` : ""}
                  {s.label}
                </option>
              ))}
            </select>
            <select name="day" required aria-label="Day" className="p-input" defaultValue="1">
              {DAYS.slice(1).map((d, i) => (
                <option key={d} value={i + 1}>
                  {d}
                </option>
              ))}
            </select>
            <input name="startTime" type="time" required aria-label="Start time" className="p-input" />
            <input name="endTime" type="time" required aria-label="End time" className="p-input" />
            <select name="staffId" aria-label="Teacher" className="p-input" defaultValue="">
              <option value="">Teacher (optional)</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <Submit>Add slot</Submit>
          </ActionForm>
        </Card>
      )}
    </>
  );
}
