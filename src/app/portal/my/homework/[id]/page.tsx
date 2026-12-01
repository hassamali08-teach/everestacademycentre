import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, CircleCheck } from "lucide-react";
import { FileLink } from "@/components/portal/file-link";
import { ActionForm } from "@/components/portal/form";
import { Badge, Card, PageTitle, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { db } from "@/lib/db";
import { ACCEPT, ACCEPT_LABEL, MAX_UPLOAD_LABEL } from "@/lib/files";
import { subjectName } from "@/lib/teaching";
import { submitHomework } from "../../../teaching-actions";
import { myRecord } from "../../shared";

export const metadata = { title: "Homework" };

export default async function MyHomeworkDetail({ params, searchParams }: PageProps<"/portal/my/homework/[id]">) {
  const { records, user, missing } = await myRecord(searchParams, "/portal/my/homework");
  if (!records.length) return missing;
  const id = Number((await params).id);
  const hw = id ? await db.homework.findUnique({ where: { id }, include: { subject: { include: { teachers: { include: { staff: true } } } } } }) : null;
  if (!hw) notFound();
  // The student record (theirs, or their child's) that takes this subject.
  const link = await db.studentSubject.findFirst({ where: { subjectId: hw.subjectId, studentId: { in: records.map((r) => r.id) } }, orderBy: { studentId: "desc" } });
  if (!link) notFound();
  const sub = await db.homeworkSubmission.findUnique({ where: { homeworkId_studentId: { homeworkId: hw.id, studentId: link.studentId } } });
  const canSubmit = user.role === "STUDENT" && !sub?.reviewedAt;
  const teacher = hw.subject.teachers.map((t) => t.staff.name).join(", ");

  return (
    <>
      <Link href="/portal/my/homework" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-navy-900">
        <ArrowLeft className="size-4" /> Homework
      </Link>
      <PageTitle title={hw.title} sub={`${subjectName(hw.subject)}${teacher ? ` · ${teacher}` : ""}`}>
        <span className="flex items-center gap-1.5 rounded-full bg-gold-500/15 px-3 py-1.5 text-xs font-semibold text-navy-900">
          <CalendarDays className="size-3.5" /> {hw.dueDate ? `Due ${fmtDate(hw.dueDate)}` : "No due date"}
        </span>
        <Badge value={sub?.reviewedAt ? "PAID" : sub ? "IN_PROGRESS" : "PENDING"} label={sub?.reviewedAt ? "Reviewed" : sub ? "Handed in" : "To do"} />
      </PageTitle>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-6">
          <Card title="Instructions">
            <div className="space-y-4 p-5 sm:p-6">
              <p className="whitespace-pre-line leading-relaxed text-ink/85">{hw.description ?? "Your teacher did not add written instructions."}</p>
              {hw.fileName && <FileLink kind="homework" id={hw.id} name={hw.fileName} bytes={hw.size} />}
            </div>
          </Card>

          {sub?.reviewedAt && (
            <section className="on-dark overflow-hidden rounded-3xl bg-navy-900 p-6 text-white sm:p-7">
              <p className="flex items-center gap-2 text-sm font-semibold text-gold-400">
                <CircleCheck className="size-4" /> Reviewed {fmtDate(sub.reviewedAt)}
              </p>
              {sub.mark && (
                <p className="mt-3 text-4xl font-semibold tracking-tight">
                  {sub.mark} <span className="accent text-2xl">your mark</span>
                </p>
              )}
              {sub.feedback && <p className="mt-3 whitespace-pre-line leading-relaxed text-white/80">{sub.feedback}</p>}
            </section>
          )}
        </div>

        <Card title={sub ? (user.role === "PARENT" ? "Work handed in" : "Your work") : "Hand in your work"} className="self-start">
          <div className="p-5 sm:p-6">
            {sub && (
              <div className="mb-5 space-y-3">
                <p className="text-sm text-muted">Handed in {fmtDate(sub.submittedAt)}</p>
                {sub.text && <p className="whitespace-pre-line rounded-2xl bg-cream p-4 text-sm leading-relaxed text-ink/85">{sub.text}</p>}
                {sub.fileName && <FileLink kind="submission" id={sub.id} name={sub.fileName} bytes={sub.size} />}
              </div>
            )}
            {canSubmit ? (
              <ActionForm action={submitHomework} className="space-y-3">
                <input type="hidden" name="homeworkId" value={hw.id} />
                <label className="block">
                  <span className="p-label">{sub ? "Change your answer" : "Your answer"}</span>
                  <textarea name="text" rows={7} defaultValue={sub?.text ?? ""} className="p-input" />
                </label>
                <label className="block">
                  <span className="p-label">{sub?.fileName ? "Replace your file" : "Attach a file (optional)"}</span>
                  <input name="file" type="file" accept={ACCEPT} className="p-input file:mr-3 file:rounded-full file:border-0 file:bg-ice file:px-3 file:py-1 file:text-xs file:font-semibold" />
                  <span className="mt-1 block text-xs text-muted">
                    {ACCEPT_LABEL}, up to {MAX_UPLOAD_LABEL}.
                  </span>
                </label>
                <Submit>{sub ? "Update my work" : "Hand in homework"}</Submit>
                {sub && <p className="text-xs text-muted">You can change your work until your teacher reviews it.</p>}
              </ActionForm>
            ) : (
              !sub && <p className="text-sm text-muted">Nothing has been handed in yet. Only the student can hand in homework, from their own login.</p>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
