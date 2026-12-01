import { Card, Empty, PageTitle, TableWrap } from "@/components/portal/kit";
import { db } from "@/lib/db";
import { myRecord } from "../shared";

export const metadata = { title: "Results" };

export default async function MyResults({ searchParams }: PageProps<"/portal/my/results">) {
  const { record, switcher, missing } = await myRecord(searchParams, "/portal/my/results");
  if (!record) return missing;
  // Only results the school has published are visible to students and parents.
  const results = await db.examResult.findMany({ where: { studentId: record.id, paper: { exam: { resultsPublished: true } } }, include: { paper: { include: { exam: true } } }, orderBy: { paper: { label: "asc" } } });
  const exams = [...new Map(results.map((r) => [r.paper.examId, r.paper.exam])).values()];

  return (
    <>
      <PageTitle title="Results" sub={`${record.name} · ${record.session.label}`}>
        {switcher}
        <a href={`/print/report-card/${record.id}`} className="p-btn-ghost">
          Print report card
        </a>
      </PageTitle>
      {exams.length ? (
        <div className="space-y-6">
          {exams.map((exam) => {
            const rows = results.filter((r) => r.paper.examId === exam.id);
            const got = rows.reduce((t, r) => t + Number(r.marks), 0);
            const max = rows.reduce((t, r) => t + r.paper.maxMarks, 0);
            return (
              <Card key={exam.id} title={exam.label} action={<span className="text-sm font-semibold text-navy-900">{max ? Math.round((got / max) * 100) : 0}% overall</span>}>
                <TableWrap>
                  <table className="p-table">
                    <thead>
                      <tr>
                        <th>Paper</th>
                        <th>Marks</th>
                        <th>Out of</th>
                        <th>Percent</th>
                        <th>Remark</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.id}>
                          <td className="font-semibold text-navy-900">{r.paper.label}</td>
                          <td>{Number(r.marks)}</td>
                          <td>{r.paper.maxMarks}</td>
                          <td>{Math.round((Number(r.marks) / r.paper.maxMarks) * 100)}%</td>
                          <td className="text-muted">{r.remark ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <Empty title="No published results yet" hint="Results appear here once your school publishes them." />
        </Card>
      )}
    </>
  );
}
