import Link from "next/link";
import { CalendarDays, Paperclip } from "lucide-react";
import { ActionForm } from "@/components/portal/form";
import { Card, Empty, PageTitle, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { ACCEPT, ACCEPT_LABEL, MAX_UPLOAD_LABEL } from "@/lib/files";
import { workContext } from "@/lib/school";
import { canEditTeaching, canViewTeaching, manageableSubjects, subjectName, subjectScope } from "@/lib/teaching";
import { redirect } from "next/navigation";
import { saveHomework } from "../teaching-actions";

export const metadata = { title: "Homework" };

export default async function HomeworkPage({ searchParams }: PageProps<"/portal/homework">) {
  const user = await requireStaff();
  if (!canViewTeaching(user)) redirect("/portal?denied=1");
  const { schoolId } = await workContext(user);
  const subjects = await manageableSubjects(user, schoolId);
  const picked = Number((await searchParams).subject) || 0;
  const subjectId = subjects.some((s) => s.id === picked) ? picked : 0;
  const rows = await db.homework.findMany({
    where: { subject: subjectScope(user, schoolId), ...(subjectId ? { subjectId } : {}) },
    orderBy: [{ createdAt: "desc" }],
    take: 100,
    include: { subject: { include: { _count: { select: { students: true } } } }, submissions: { select: { reviewedAt: true } } },
  });
  const edit = canEditTeaching(user);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageTitle title="Homework" sub={user.role === "TEACHER" ? "Homework for the subjects you teach" : "Homework across the school"}>
        <form className="flex items-center gap-2">
          <select name="subject" defaultValue={subjectId || ""} aria-label="Subject" className="p-input !w-auto max-w-60">
            <option value="">All subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {subjectName(s)}
              </option>
            ))}
          </select>
          <button className="p-btn-ghost">Show</button>
        </form>
      </PageTitle>

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="space-y-3">
          {rows.length ? (
            rows.map((h) => {
              const waiting = h.submissions.filter((s) => !s.reviewedAt).length;
              const overdue = h.dueDate && h.dueDate.toISOString().slice(0, 10) < today;
              return (
                <Link key={h.id} href={`/portal/homework/${h.id}`} className="p-card group block p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-chip sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-navy-900 px-2.5 py-1 text-[0.7rem] font-bold tracking-wide text-white">{h.subject.code ?? h.subject.label}</span>
                        {h.fileName && (
                          <span className="inline-flex items-center gap-1 text-xs text-muted">
                            <Paperclip className="size-3.5" /> File attached
                          </span>
                        )}
                      </p>
                      <h2 className="mt-2.5 text-lg font-semibold tracking-tight text-navy-900 group-hover:underline">{h.title}</h2>
                      {h.description && <p className="mt-1 line-clamp-2 max-w-2xl text-sm text-muted">{h.description}</p>}
                    </div>
                    <p className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${overdue ? "bg-slate-100 text-slate-600" : "bg-gold-500/15 text-navy-900"}`}>
                      <CalendarDays className="size-3.5" /> {h.dueDate ? `Due ${fmtDate(h.dueDate)}` : "No due date"}
                    </p>
                  </div>
                  <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-4 text-sm">
                    <div>
                      <dt className="text-xs text-muted">Handed in</dt>
                      <dd className="font-semibold text-navy-900">
                        {h.submissions.length} of {h.subject._count.students}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Waiting for your feedback</dt>
                      <dd className={`font-semibold ${waiting ? "text-amber-700" : "text-navy-900"}`}>{waiting}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Set on</dt>
                      <dd className="font-semibold text-navy-900">{fmtDate(h.createdAt)}</dd>
                    </div>
                  </dl>
                </Link>
              );
            })
          ) : (
            <Card>
              <Empty title="No homework set yet" hint={edit ? "Set the first piece of homework with the form." : "Homework set by teachers will appear here."} />
            </Card>
          )}
        </div>

        {edit && (
          <Card title="Set homework" className="self-start">
            {subjects.length ? (
              <ActionForm action={saveHomework} className="space-y-3 p-5">
                <label className="block">
                  <span className="p-label">Subject</span>
                  <select name="subjectId" required defaultValue={subjectId || ""} className="p-input">
                    <option value="" disabled>
                      Choose a subject
                    </option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {subjectName(s)} ({s._count.students} students)
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="p-label">Title</span>
                  <input name="title" required maxLength={200} placeholder="e.g. Unit 2 problem set" className="p-input" />
                </label>
                <label className="block">
                  <span className="p-label">Instructions</span>
                  <textarea name="description" rows={5} className="p-input" />
                </label>
                <label className="block">
                  <span className="p-label">Due date</span>
                  <input name="dueDate" type="date" min={today} className="p-input" />
                </label>
                <label className="block">
                  <span className="p-label">Attach a file (optional)</span>
                  <input name="file" type="file" accept={ACCEPT} className="p-input file:mr-3 file:rounded-full file:border-0 file:bg-ice file:px-3 file:py-1 file:text-xs file:font-semibold" />
                  <span className="mt-1 block text-xs text-muted">
                    {ACCEPT_LABEL}, up to {MAX_UPLOAD_LABEL}.
                  </span>
                </label>
                <Submit>Set homework</Submit>
              </ActionForm>
            ) : (
              <Empty title="No subjects assigned to you" hint="Ask an administrator to assign your subjects under Classes & subjects." />
            )}
          </Card>
        )}
      </div>
    </>
  );
}
