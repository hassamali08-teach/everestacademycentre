import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle, TableWrap, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { db } from "@/lib/db";
import { requestLeave, withdrawLeave } from "../../module-actions";
import { myRecord } from "../shared";

export const metadata = { title: "Leave" };

export default async function MyLeave({ searchParams }: PageProps<"/portal/my/leave">) {
  const { records, missing, user } = await myRecord(searchParams, "/portal/my/leave");
  if (!records.length) return missing;
  const leaves = await db.leave.findMany({ where: { studentId: { in: records.map((r) => r.id) } }, include: { student: true }, orderBy: { startDate: "desc" }, take: 100 });
  // One entry per person: the newest record of each child.
  const people = [...new Map(records.map((r) => [r.name, r])).values()];

  return (
    <>
      <PageTitle title="Leave" sub="Tell the school about a planned absence. The office approves or declines each request." />
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card title="Your requests">
          {leaves.length ? (
            <TableWrap>
              <table className="p-table">
                <thead>
                  <tr>
                    {user.role === "PARENT" && <th>Student</th>}
                    <th>Dates</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((l) => (
                    <tr key={l.id}>
                      {user.role === "PARENT" && <td className="font-semibold text-navy-900">{l.student?.name}</td>}
                      <td className="whitespace-nowrap">
                        {fmtDate(l.startDate)}
                        {l.endDate > l.startDate ? ` to ${fmtDate(l.endDate)}` : ""}
                      </td>
                      <td className="max-w-xs text-sm text-muted">{l.reason}</td>
                      <td>
                        <Badge value={l.status === "APPROVED" ? "ACTIVE" : l.status === "REJECTED" ? "UNPAID" : "PENDING"} label={l.status === "APPROVED" ? "Approved" : l.status === "REJECTED" ? "Declined" : "Waiting"} />
                      </td>
                      <td className="text-right">
                        {l.status === "PENDING" && (
                          <form action={withdrawLeave}>
                            <input type="hidden" name="id" value={l.id} />
                            <Submit className="text-xs font-semibold text-red-600 hover:underline" confirm="Withdraw this leave request?">
                              Withdraw
                            </Submit>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          ) : (
            <Empty title="No leave requests yet" />
          )}
        </Card>

        <Card title="Request leave" className="self-start">
          <ActionForm action={requestLeave} className="space-y-3 p-5">
            {people.length > 1 ? (
              <label className="block">
                <span className="p-label">Student</span>
                <select name="studentId" className="p-input">
                  {people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <input type="hidden" name="studentId" value={people[0].id} />
            )}
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="p-label">First day</span>
                <input name="startDate" type="date" required className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Last day</span>
                <input name="endDate" type="date" className="p-input" />
              </label>
            </div>
            <label className="block">
              <span className="p-label">Reason</span>
              <textarea name="reason" required rows={3} maxLength={1000} className="p-input" />
            </label>
            <Submit className="p-btn-primary w-full">Send request</Submit>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
