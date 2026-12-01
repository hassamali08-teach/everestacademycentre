import { ActionForm } from "@/components/portal/form";
import { Card, Empty, PageTitle } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { addClass, addSection, addSubject, assignTeacher } from "../actions";

export const metadata = { title: "Classes & subjects" };

export default async function Classes({ searchParams }: PageProps<"/portal/classes">) {
  const user = await requireStaff("view_subjects");
  const { schoolId, sessionId, session } = await workContext(user);
  const [classes, teachers] = await Promise.all([
    db.schoolClass.findMany({
      where: { schoolId },
      orderBy: [{ sort: "asc" }, { label: "asc" }],
      include: {
        sections: { orderBy: { label: "asc" }, include: { _count: { select: { students: { where: { sessionId, status: "ACTIVE" } } } } } },
        subjects: { orderBy: [{ code: "asc" }, { label: "asc" }], include: { teachers: { include: { staff: true } }, _count: { select: { students: true } } } },
      },
    }),
    db.staff.findMany({ where: { schoolId, isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const openId = Number((await searchParams).class) || classes[0]?.id;
  const open = classes.find((c) => c.id === openId);
  const manage = can(user, "manage_classes");
  const editSubjects = can(user, "edit_subjects");

  return (
    <>
      <PageTitle title="Classes & subjects" sub={`Student counts are for ${session?.label ?? "the current session"}`} />
      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <div className="space-y-4">
          <Card>
            <ul className="divide-y divide-line">
              {classes.map((c) => (
                <li key={c.id}>
                  <a href={`/portal/classes?class=${c.id}`} className={`flex items-center justify-between px-5 py-3.5 text-sm transition ${c.id === openId ? "bg-navy-900 text-white" : "hover:bg-ice/70"}`}>
                    <span className="font-semibold tracking-tight text-lg">{c.label}</span>
                    <span className={c.id === openId ? "text-white/70" : "text-muted"}>
                      {c.subjects.length} subjects · {c.sections.reduce((t, s) => t + s._count.students, 0)} students
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Card>
          {manage && (
            <Card title="Add a class">
              <ActionForm action={addClass} className="flex gap-2 p-4">
                <input name="label" required placeholder="e.g. Grade 8" className="p-input" aria-label="Class name" />
                <Submit>Add</Submit>
              </ActionForm>
            </Card>
          )}
        </div>

        {open ? (
          <div className="space-y-6">
            <Card title={`${open.label} sections`}>
              <div className="flex flex-wrap gap-2 p-5">
                {open.sections.map((s) => (
                  <span key={s.id} className="rounded-xl border border-line bg-ice/60 px-4 py-2 text-sm">
                    <span className="font-semibold text-navy-900">{s.label}</span> <span className="text-muted">· {s._count.students} students</span>
                  </span>
                ))}
              </div>
              {manage && (
                <ActionForm action={addSection} className="flex max-w-sm gap-2 border-t border-line p-4">
                  <input type="hidden" name="classId" value={open.id} />
                  <input name="label" required placeholder="New section name" className="p-input" aria-label="Section name" />
                  <Submit className="p-btn-ghost">Add section</Submit>
                </ActionForm>
              )}
            </Card>

            <Card title={`${open.label} subjects`}>
              {open.subjects.length ? (
                <div className="overflow-x-auto">
                  <table className="p-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Subject</th>
                        <th>Students</th>
                        <th>Teacher</th>
                      </tr>
                    </thead>
                    <tbody>
                      {open.subjects.map((s) => (
                        <tr key={s.id}>
                          <td className="font-mono text-xs font-semibold text-navy-900">{s.code ?? "—"}</td>
                          <td>{s.label}</td>
                          <td>{s._count.students}</td>
                          <td>
                            {editSubjects ? (
                              <form action={assignTeacher} className="flex items-center gap-2">
                                <input type="hidden" name="subjectId" value={s.id} />
                                <select name="staffId" defaultValue={s.teachers[0]?.staffId ?? ""} aria-label={`Teacher for ${s.label}`} className="p-input !w-44 !py-1.5 text-xs">
                                  <option value="">Unassigned</option>
                                  {teachers.map((t) => (
                                    <option key={t.id} value={t.id}>
                                      {t.name}
                                    </option>
                                  ))}
                                </select>
                                <Submit className="p-btn-ghost !px-2.5 !py-1.5 text-xs">Save</Submit>
                              </form>
                            ) : (
                              (s.teachers.map((t) => t.staff.name).join(", ") || "Unassigned")
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty title="No subjects in this class yet" />
              )}
              {can(user, "add_subjects") && (
                <ActionForm action={addSubject} className="grid gap-2 border-t border-line p-4 sm:grid-cols-[8rem_1fr_auto]">
                  <input type="hidden" name="classId" value={open.id} />
                  <input name="code" placeholder="Code" className="p-input" aria-label="Subject code" />
                  <input name="label" required placeholder="Subject name" className="p-input" aria-label="Subject name" />
                  <Submit className="p-btn-ghost">Add subject</Submit>
                </ActionForm>
              )}
            </Card>
          </div>
        ) : (
          <Card>
            <Empty title="No classes yet" hint="Add your first class on the left." />
          </Card>
        )}
      </div>
    </>
  );
}
