import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { addPaper, saveMarks, toggleResults } from "../../actions";

export const metadata = { title: "Exam" };

export default async function ExamPage({ params, searchParams }: PageProps<"/portal/exams/[id]">) {
  const user = await requireStaff("view_exams");
  const { schoolId, sessionId } = await workContext(user);
  const id = Number((await params).id);
  const exam = id ? await db.exam.findFirst({ where: { id, schoolId }, include: { papers: { orderBy: { label: "asc" }, include: { _count: { select: { results: true } } } } } }) : null;
  if (!exam) notFound();
  const paperId = Number((await searchParams).paper) || exam.papers[0]?.id;
  const paper = exam.papers.find((p) => p.id === paperId);
  const [subjects, students] = await Promise.all([
    db.subject.findMany({ where: { schoolClass: { schoolId } }, orderBy: [{ code: "asc" }, { label: "asc" }], include: { schoolClass: true } }),
    paper?.subjectId
      ? db.student.findMany({ where: { schoolId, sessionId, status: "ACTIVE", subjects: { some: { subjectId: paper.subjectId } } }, orderBy: { name: "asc" }, include: { results: { where: { paperId: paper.id } } } })
      : [],
  ]);
  const canMark = can(user, "add_exam_results");

  return (
    <>
      <Link href="/portal/exams" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-navy-900">
        <ArrowLeft className="size-4" /> Exams
      </Link>
      <PageTitle title={exam.label} sub={`${fmtDate(exam.startDate)} to ${fmtDate(exam.endDate)}`}>
        <Badge value={exam.resultsPublished ? "PAID" : "PENDING"} label={exam.resultsPublished ? "results published" : "results hidden"} />
        {can(user, "edit_exam_results") && (
          <form action={toggleResults}>
            <input type="hidden" name="id" value={exam.id} />
            <Submit className="p-btn-ghost" confirm={exam.resultsPublished ? "Hide results from students and parents?" : "Publish results? Students and parents will see their marks."}>
              {exam.resultsPublished ? "Hide results" : "Publish results"}
            </Submit>
          </form>
        )}
      </PageTitle>

      <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
        <div className="space-y-4">
          <Card title="Papers">
            {exam.papers.length ? (
              <ul className="divide-y divide-line">
                {exam.papers.map((p) => (
                  <li key={p.id}>
                    <a href={`/portal/exams/${exam.id}?paper=${p.id}`} className={`block px-5 py-3 text-sm ${p.id === paperId ? "bg-navy-900 text-white" : "hover:bg-ice/70"}`}>
                      <span className="font-semibold">{p.label}</span>
                      <span className={`block text-xs ${p.id === paperId ? "text-white/70" : "text-muted"}`}>
                        Out of {p.maxMarks} · {p._count.results} marked
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No papers yet" hint="Add one paper per subject." />
            )}
          </Card>
          {can(user, "edit_exams") && (
            <Card title="Add a paper">
              <ActionForm action={addPaper} className="space-y-3 p-4">
                <input type="hidden" name="examId" value={exam.id} />
                <select name="subjectId" required defaultValue="" aria-label="Subject" className="p-input">
                  <option value="" disabled>
                    Subject
                  </option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code ? `${s.code} ` : ""}
                      {s.label} ({s.schoolClass.label})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input name="date" type="date" aria-label="Paper date" className="p-input" />
                  <input name="maxMarks" type="number" min="1" defaultValue="100" aria-label="Maximum marks" className="p-input" />
                </div>
                <Submit className="p-btn-ghost w-full">Add paper</Submit>
              </ActionForm>
            </Card>
          )}
        </div>

        <Card title={paper ? `Marks: ${paper.label}` : "Marks"}>
          {paper && students.length ? (
            <ActionForm action={saveMarks} key={paper.id}>
              <input type="hidden" name="paperId" value={paper.id} />
              <ul className="divide-y divide-line">
                {students.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-4 px-5 py-3">
                    <span>
                      <span className="font-semibold text-navy-900">{s.name}</span>
                      <span className="block text-xs text-muted">{s.enrollmentNumber ?? ""}</span>
                    </span>
                    <span className="flex items-center gap-2 text-sm text-muted">
                      <input
                        name={`m-${s.id}`}
                        type="number"
                        min="0"
                        max={paper.maxMarks}
                        step="0.5"
                        defaultValue={s.results[0] ? Number(s.results[0].marks) : ""}
                        disabled={!canMark}
                        aria-label={`Marks for ${s.name}`}
                        className="p-input !w-24 text-right"
                      />
                      / {paper.maxMarks}
                    </span>
                  </li>
                ))}
              </ul>
              {canMark && (
                <div className="flex justify-end border-t border-line bg-ice/50 p-4">
                  <Submit>Save marks</Submit>
                </div>
              )}
            </ActionForm>
          ) : (
            <Empty title={paper ? "No active students take this subject in the selected session" : "Select or add a paper"} hint={paper ? "Switch the session at the top right if this exam belongs to another term." : undefined} />
          )}
        </Card>
      </div>
    </>
  );
}
