import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { FileLink } from "@/components/portal/file-link";
import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { ACCEPT } from "@/lib/files";
import { workContext } from "@/lib/school";
import { canEditTeaching, canManageSubject, canViewTeaching, subjectName } from "@/lib/teaching";
import { deleteHomework, reviewSubmission, saveHomework } from "../../teaching-actions";

export const metadata = { title: "Homework" };

export default async function HomeworkDetail({ params }: PageProps<"/portal/homework/[id]">) {
  const user = await requireStaff();
  if (!canViewTeaching(user)) redirect("/portal?denied=1");
  const { schoolId } = await workContext(user);
  const id = Number((await params).id);
  const hw = id ? await db.homework.findUnique({ where: { id }, include: { subject: { include: { schoolClass: true } }, submissions: { orderBy: { submittedAt: "desc" }, include: { student: true } } } }) : null;
  if (!hw || !(await canManageSubject(user, schoolId, hw.subjectId))) notFound();
  const edit = canEditTeaching(user);
  const handedIn = new Set(hw.submissions.map((s) => s.studentId));
  const roster = await db.student.findMany({ where: { schoolId, status: "ACTIVE", subjects: { some: { subjectId: hw.subjectId } } }, orderBy: { name: "asc" }, select: { id: true, name: true } });
  const missing = roster.filter((s) => !handedIn.has(s.id));

  return (
    <>
      <Link href="/portal/homework" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-navy-900">
        <ArrowLeft className="size-4" /> Homework
      </Link>
      <PageTitle title={hw.title} sub={`${subjectName(hw.subject)} · ${hw.subject.schoolClass.label}`}>
        <span className="flex items-center gap-1.5 rounded-full bg-gold-500/15 px-3 py-1.5 text-xs font-semibold text-navy-900">
          <CalendarDays className="size-3.5" /> {hw.dueDate ? `Due ${fmtDate(hw.dueDate)}` : "No due date"}
        </span>
      </PageTitle>

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          <Card title="Instructions">
            <div className="space-y-4 p-5 sm:p-6">
              <p className="whitespace-pre-line leading-relaxed text-ink/85">{hw.description ?? "No written instructions."}</p>
              {hw.fileName && <FileLink kind="homework" id={hw.id} name={hw.fileName} bytes={hw.size} />}
            </div>
          </Card>

          <Card title={`Handed in (${hw.submissions.length} of ${roster.length})`}>
            {hw.submissions.length ? (
              <ul className="divide-y divide-line">
                {hw.submissions.map((s) => (
                  <li key={s.id} className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="flex items-center gap-3">
                        <span className="grid size-9 place-items-center rounded-full bg-sky-100 text-xs font-semibold text-navy-900">{s.student.name.slice(0, 2).toUpperCase()}</span>
                        <span>
                          <Link href={`/portal/students/${s.studentId}`} className="font-semibold text-navy-900 hover:underline">
                            {s.student.name}
                          </Link>
                          <span className="block text-xs text-muted">Handed in {fmtDate(s.submittedAt)}</span>
                        </span>
                      </p>
                      <Badge value={s.reviewedAt ? "PAID" : "PENDING"} label={s.reviewedAt ? "Reviewed" : "Waiting for feedback"} />
                    </div>
                    {s.text && <p className="mt-4 whitespace-pre-line rounded-2xl bg-cream p-4 text-sm leading-relaxed text-ink/85">{s.text}</p>}
                    {s.fileName && (
                      <p className="mt-3">
                        <FileLink kind="submission" id={s.id} name={s.fileName} bytes={s.size} />
                      </p>
                    )}
                    {edit ? (
                      <ActionForm action={reviewSubmission} className="mt-4 grid gap-2 sm:grid-cols-[8rem_1fr_auto]">
                        <input type="hidden" name="id" value={s.id} />
                        <input name="mark" defaultValue={s.mark ?? ""} placeholder="Mark" aria-label={`Mark for ${s.student.name}`} maxLength={40} className="p-input" />
                        <input name="feedback" defaultValue={s.feedback ?? ""} placeholder="Feedback for the student" aria-label={`Feedback for ${s.student.name}`} className="p-input" />
                        <Submit className="p-btn-ghost">{s.reviewedAt ? "Update" : "Send feedback"}</Submit>
                      </ActionForm>
                    ) : (
                      s.reviewedAt && (
                        <p className="mt-3 text-sm text-muted">
                          <span className="font-semibold text-navy-900">{s.mark ?? "No mark"}</span> {s.feedback}
                        </p>
                      )
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="Nobody has handed this in yet" hint="Work appears here as soon as a student submits it." />
            )}
          </Card>

          {missing.length > 0 && (
            <Card title={`Not handed in yet (${missing.length})`}>
              <ul className="flex flex-wrap gap-2 p-5 sm:p-6">
                {missing.map((s) => (
                  <li key={s.id}>
                    <Link href={`/portal/students/${s.id}`} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm text-ink/80 hover:border-navy-900/40">
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        {edit && (
          <div className="space-y-6 self-start">
            <Card title="Edit homework">
              <ActionForm action={saveHomework} className="space-y-3 p-5">
                <input type="hidden" name="id" value={hw.id} />
                <label className="block">
                  <span className="p-label">Title</span>
                  <input name="title" required maxLength={200} defaultValue={hw.title} className="p-input" />
                </label>
                <label className="block">
                  <span className="p-label">Instructions</span>
                  <textarea name="description" rows={6} defaultValue={hw.description ?? ""} className="p-input" />
                </label>
                <label className="block">
                  <span className="p-label">Due date</span>
                  <input name="dueDate" type="date" defaultValue={hw.dueDate?.toISOString().slice(0, 10) ?? ""} className="p-input" />
                </label>
                <label className="block">
                  <span className="p-label">{hw.fileName ? "Replace the attached file" : "Attach a file"}</span>
                  <input name="file" type="file" accept={ACCEPT} className="p-input file:mr-3 file:rounded-full file:border-0 file:bg-ice file:px-3 file:py-1 file:text-xs file:font-semibold" />
                </label>
                <Submit>Save changes</Submit>
              </ActionForm>
            </Card>
            <form action={deleteHomework}>
              <input type="hidden" name="id" value={hw.id} />
              <Submit className="p-btn-danger w-full" confirm={`Delete "${hw.title}" and the ${hw.submissions.length} submission(s) handed in for it? This cannot be undone.`}>
                Delete homework
              </Submit>
            </form>
          </div>
        )}
      </div>
    </>
  );
}
