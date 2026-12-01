import { Facts, Letterhead, Sheet, Signature } from "@/components/print/sheet";
import { db } from "@/lib/db";
import { longDate, studentForPrint } from "@/lib/print";

export const metadata = { title: "Report card" };

export default async function PrintReportCard({ params }: PageProps<"/print/report-card/[id]">) {
  const { student: s, staff } = await studentForPrint(Number((await params).id), "view_exams");
  // Families only ever see results the school has published; the office sees everything, with a note.
  const [results, attendance] = await Promise.all([
    db.examResult.findMany({ where: { studentId: s.id, ...(staff ? {} : { paper: { exam: { resultsPublished: true } } }) }, include: { paper: { include: { exam: true } } }, orderBy: [{ paper: { examId: "asc" } }, { paper: { label: "asc" } }] }),
    db.attendance.groupBy({ by: ["status"], where: { studentId: s.id }, _count: { _all: true } }),
  ]);
  const exams = [...new Map(results.map((r) => [r.paper.examId, r.paper.exam])).values()];
  const count = (status: string) => attendance.find((a) => a.status === status)?._count._all ?? 0;
  const days = attendance.reduce((t, a) => t + a._count._all, 0);
  const pct = (got: number, max: number) => (max ? `${Math.round((got / max) * 100)}%` : "—");
  const totalGot = results.reduce((t, r) => t + Number(r.marks), 0);
  const totalMax = results.reduce((t, r) => t + r.paper.maxMarks, 0);

  return (
    <Sheet back={staff ? `/portal/students/${s.id}` : "/portal/my/results"}>
      <Letterhead school={s.school} title="Report card" />
      <div className="mt-7">
        <Facts
          items={[
            ["Student", s.name],
            ["Enrollment no.", s.enrollmentNumber ?? "—"],
            ["Session", s.session.label],
            ["Class", s.section ? `${s.section.schoolClass.label} · ${s.section.label}` : "—"],
            ["Date of birth", longDate(s.dob)],
            ["Overall", pct(totalGot, totalMax)],
          ]}
        />
      </div>

      {exams.length ? (
        exams.map((exam) => {
          const rows = results.filter((r) => r.paper.examId === exam.id);
          const got = rows.reduce((t, r) => t + Number(r.marks), 0);
          const max = rows.reduce((t, r) => t + r.paper.maxMarks, 0);
          return (
            <section key={exam.id} className="mt-8 break-inside-avoid">
              <h2 className="flex items-baseline justify-between text-base font-semibold text-navy-900">
                <span>
                  {exam.label}
                  {!exam.resultsPublished && <span className="ml-2 text-xs font-normal text-amber-700">(not yet published to families)</span>}
                </span>
                <span>{pct(got, max)}</span>
              </h2>
              <table className="mt-2 w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-navy-900 text-[10px] uppercase tracking-wider text-muted">
                    <th className="py-2 font-semibold">Course</th>
                    <th className="py-2 text-right font-semibold">Mark</th>
                    <th className="py-2 text-right font-semibold">Out of</th>
                    <th className="py-2 text-right font-semibold">Percent</th>
                    <th className="py-2 pl-6 font-semibold">Remark</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-b border-line align-top">
                      <td className="py-2 font-medium text-navy-900">{r.paper.label}</td>
                      <td className="py-2 text-right">{Number(r.marks)}</td>
                      <td className="py-2 text-right">{r.paper.maxMarks}</td>
                      <td className="py-2 text-right font-semibold">{pct(Number(r.marks), r.paper.maxMarks)}</td>
                      <td className="py-2 pl-6 text-muted">{r.remark ?? ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          );
        })
      ) : (
        <p className="mt-8 rounded-xl border border-dashed border-line p-6 text-center text-muted">No {staff ? "" : "published "}results are on record for this session yet.</p>
      )}

      <section className="mt-8 break-inside-avoid">
        <h2 className="text-base font-semibold text-navy-900">Attendance</h2>
        <div className="mt-2">
          <Facts
            items={[
              ["Days recorded", days],
              ["Present", count("PRESENT")],
              ["Late", count("LATE")],
              ["Absent", count("ABSENT")],
              ["Excused", count("EXCUSED")],
              ["Attendance rate", pct(count("PRESENT") + count("LATE"), days)],
            ]}
          />
        </div>
      </section>

      <div className="mt-14 flex justify-between">
        <Signature label="Teacher" />
        <Signature label="Principal" />
      </div>
      <p className="mt-6 text-xs text-muted">Issued {longDate(new Date())}.</p>
    </Sheet>
  );
}
