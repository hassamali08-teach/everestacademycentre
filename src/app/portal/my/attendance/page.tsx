import { Badge, Card, Empty, PageTitle, TableWrap, fmtDate } from "@/components/portal/kit";
import { db } from "@/lib/db";
import { myRecord } from "../shared";

export const metadata = { title: "Attendance" };

export default async function MyAttendance({ searchParams }: PageProps<"/portal/my/attendance">) {
  const { record, switcher, missing } = await myRecord(searchParams, "/portal/my/attendance");
  if (!record) return missing;
  const rows = await db.attendance.findMany({ where: { studentId: record.id }, orderBy: { date: "desc" }, take: 120 });
  const count = (s: string) => rows.filter((r) => r.status === s).length;
  const attended = count("PRESENT") + count("LATE");

  return (
    <>
      <PageTitle title="Attendance" sub={`${record.name} · ${record.session.label}`}>
        {switcher}
      </PageTitle>
      {rows.length ? (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-4">
            {[
              ["Attended", `${Math.round((attended / rows.length) * 100)}%`],
              ["Present", count("PRESENT")],
              ["Late", count("LATE")],
              ["Absent", count("ABSENT")],
            ].map(([k, v]) => (
              <div key={k} className="p-card p-5">
                <p className="text-xs text-muted">{k}</p>
                <p className="mt-1 font-semibold tracking-tight text-3xl text-navy-900">{v}</p>
              </div>
            ))}
          </div>
          <Card>
            <TableWrap>
              <table className="p-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>{fmtDate(r.date)}</td>
                      <td>
                        <Badge value={r.status} />
                      </td>
                      <td className="text-muted">{r.reason ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          </Card>
        </>
      ) : (
        <Card>
          <Empty title="No attendance recorded yet" />
        </Card>
      )}
    </>
  );
}
