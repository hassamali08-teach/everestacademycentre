import Link from "next/link";
import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle, TableWrap, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { createExam } from "../actions";

export const metadata = { title: "Exams & results" };

export default async function Exams() {
  const user = await requireStaff("view_exams");
  const { schoolId } = await workContext(user);
  const exams = await db.exam.findMany({ where: { schoolId }, orderBy: [{ startDate: "desc" }, { id: "desc" }], include: { _count: { select: { papers: true } } } });

  return (
    <>
      <PageTitle title="Exams & results" />
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card>
          {exams.length ? (
            <TableWrap>
              <table className="p-table">
                <thead>
                  <tr>
                    <th>Exam</th>
                    <th>Starts</th>
                    <th>Ends</th>
                    <th>Papers</th>
                    <th>Results</th>
                  </tr>
                </thead>
                <tbody>
                  {exams.map((e) => (
                    <tr key={e.id}>
                      <td>
                        <Link href={`/portal/exams/${e.id}`} className="font-semibold text-navy-900 hover:underline">
                          {e.label}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap">{fmtDate(e.startDate)}</td>
                      <td className="whitespace-nowrap">{fmtDate(e.endDate)}</td>
                      <td>{e._count.papers}</td>
                      <td>
                        <Badge value={e.resultsPublished ? "PAID" : "PENDING"} label={e.resultsPublished ? "published" : "not published"} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          ) : (
            <Empty title="No exams yet" />
          )}
        </Card>
        {can(user, "add_exams") && (
          <Card title="Create an exam" className="self-start">
            <ActionForm action={createExam} className="space-y-3 p-5">
              <label className="block">
                <span className="p-label">Exam name</span>
                <input name="label" required placeholder="e.g. Final exam, Fall 2026" className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Start date</span>
                <input name="startDate" type="date" className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">End date</span>
                <input name="endDate" type="date" className="p-input" />
              </label>
              <Submit>Create exam</Submit>
            </ActionForm>
          </Card>
        )}
      </div>
    </>
  );
}
