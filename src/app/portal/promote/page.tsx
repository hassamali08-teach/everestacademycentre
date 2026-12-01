import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { promoteStudents, transferStudent } from "../module-actions";

export const metadata = { title: "Promote & transfer" };

export default async function Promote({ searchParams }: PageProps<"/portal/promote">) {
  const user = await requireStaff();
  const mayPromote = can(user, "manage_promote");
  const mayTransfer = can(user, "manage_transfer_student");
  const { schoolId, sessions, session } = await workContext(user);
  const sp = await searchParams;
  const from = sessions.find((s) => s.id === Number(sp.from)) ?? session;
  const fromSection = Number(sp.section) || 0;

  const [classes, students, schools] = await Promise.all([
    db.schoolClass.findMany({ where: { schoolId }, orderBy: [{ sort: "asc" }, { label: "asc" }], include: { sections: { orderBy: { label: "asc" } } } }),
    from ? db.student.findMany({ where: { schoolId, sessionId: from.id, status: "ACTIVE", ...(fromSection ? { sectionId: fromSection } : {}) }, orderBy: { name: "asc" }, include: { section: { include: { schoolClass: true } } } }) : [],
    db.school.findMany({ where: { isActive: true, NOT: { id: schoolId } }, orderBy: { name: "asc" } }),
  ]);
  const sections = classes.flatMap((c) => c.sections.map((s) => ({ id: s.id, label: `${c.label} · ${s.label}` })));
  const next = sessions.filter((s) => from && s.startDate > from.startDate).at(-1) ?? sessions.find((s) => s.isCurrent && s.id !== from?.id);

  if (!mayPromote && !mayTransfer) {
    return (
      <Card>
        <Empty title="You do not have access to this page" hint="Ask an administrator to give your role the promote or transfer permission." />
      </Card>
    );
  }

  return (
    <>
      <PageTitle title="Promote & transfer" sub="Move students into the next session, or record a student leaving for another school.">
        <form className="flex flex-wrap items-center gap-2">
          <select name="from" defaultValue={from?.id} aria-label="From session" className="p-input !w-auto">
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <select name="section" defaultValue={fromSection || ""} aria-label="Class" className="p-input !w-auto">
            <option value="">All classes</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <button className="p-btn-ghost">Show</button>
        </form>
      </PageTitle>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        {mayPromote && (
          <Card title={`Active students in ${from?.label ?? "this session"} (${students.length})`}>
            {students.length ? (
              <ActionForm action={promoteStudents}>
                <div className="grid gap-3 border-b border-line bg-ice/50 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <label className="block">
                    <span className="p-label">Promote into session</span>
                    <select name="toSessionId" required defaultValue={next?.id ?? ""} className="p-input">
                      <option value="">Select session</option>
                      {sessions
                        .filter((s) => s.id !== from?.id)
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                            {s.isCurrent ? " (current)" : ""}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="p-label">Class and section</span>
                    <select name="toSectionId" required defaultValue="" className="p-input">
                      <option value="">Select class</option>
                      {sections.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Submit confirm="Promote the ticked students? Each gets a new record in the chosen session; the current record stays as history.">Promote ticked students</Submit>
                </div>
                <ul className="max-h-[34rem] divide-y divide-line overflow-y-auto">
                  {students.map((s) => (
                    <li key={s.id}>
                      <label className="flex cursor-pointer items-center gap-3 px-5 py-3 hover:bg-ice/50">
                        <input type="checkbox" name="ids" value={s.id} className="size-4 accent-navy-900" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-navy-900">{s.name}</span>
                          <span className="block truncate text-xs text-muted">
                            {s.section ? `${s.section.schoolClass.label} · ${s.section.label}` : "No class"} · {s.enrollmentNumber ?? "no enrollment no."}
                          </span>
                        </span>
                        <Badge value={s.status} />
                      </label>
                    </li>
                  ))}
                </ul>
                <p className="border-t border-line px-5 py-3 text-xs text-muted">Tick the students to promote. Anyone who already has a record in the target session is skipped, so it is safe to run this twice. Logins and parent links carry over; courses are chosen again for the new session.</p>
              </ActionForm>
            ) : (
              <Empty title="No active students match" hint="Pick another session or class above." />
            )}
          </Card>
        )}

        {mayTransfer && (
          <Card title="Transfer a student" className="self-start">
            <ActionForm action={transferStudent} className="space-y-3 p-5">
              <label className="block">
                <span className="p-label">Student</span>
                <select name="id" required defaultValue="" className="p-input">
                  <option value="">Select student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                      {s.enrollmentNumber ? ` (${s.enrollmentNumber})` : ""}
                    </option>
                  ))}
                </select>
              </label>
              {schools.length > 0 && (
                <label className="block">
                  <span className="p-label">Moving to</span>
                  <select name="toSchoolId" defaultValue="" className="p-input">
                    <option value="">A school outside this system</option>
                    {schools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="block">
                <span className="p-label">Name of the other school{schools.length ? " (if outside)" : ""}</span>
                <input name="toName" maxLength={160} className="p-input" />
              </label>
              <Submit className="p-btn-primary w-full" confirm="Mark this student as transferred? They leave the active list of this school.">
                Transfer student
              </Submit>
              <p className="text-xs text-muted">The student is marked as transferred here and keeps their history. If you pick a school in this system, a new record is created there.</p>
            </ActionForm>
          </Card>
        )}
      </div>
    </>
  );
}
