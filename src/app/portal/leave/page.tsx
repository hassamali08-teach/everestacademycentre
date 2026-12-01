import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle, TableWrap, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { can, isAdmin, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { decideLeave, requestLeave, withdrawLeave } from "../module-actions";

export const metadata = { title: "Leave" };

const days = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000) + 1;

export default async function Leave() {
  const user = await requireStaff();
  const { schoolId } = await workContext(user);
  const seeStaff = can(user, "view_staff_leaves");
  const seeStudents = can(user, "view_student_leaves");
  const mine = user.staffId ? await db.staff.findFirst({ where: { id: user.staffId, schoolId } }) : null;

  const [leaves, colleagues] = await Promise.all([
    db.leave.findMany({
      where: { schoolId, OR: [...(mine ? [{ staffId: mine.id }] : []), ...(seeStaff ? [{ staffId: { not: null } }] : []), ...(seeStudents ? [{ studentId: { not: null } }] : []), { id: -1 }] },
      include: { staff: true, student: { include: { section: { include: { schoolClass: true } } } } },
      orderBy: [{ status: "asc" }, { startDate: "desc" }],
      take: 200,
    }),
    can(user, "edit_staff_leaves") ? db.staff.findMany({ where: { schoolId, isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }) : [],
  ]);
  const waiting = leaves.filter((l) => l.status === "PENDING").length;

  return (
    <>
      <PageTitle title="Leave" sub={waiting ? `${waiting} request${waiting === 1 ? "" : "s"} waiting for a decision` : "No requests are waiting"} />
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card title="Requests">
          {leaves.length ? (
            <TableWrap>
              <table className="p-table">
                <thead>
                  <tr>
                    <th>Who</th>
                    <th>Dates</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((l) => {
                    const own = !!l.staffId && l.staffId === mine?.id;
                    const mayDecide = can(user, l.staffId ? "edit_staff_leaves" : "edit_student_leaves") && (!own || isAdmin(user));
                    return (
                      <tr key={l.id}>
                        <td>
                          <span className="font-semibold text-navy-900">{l.staff?.name ?? l.student?.name}</span>
                          <span className="block text-xs text-muted">{l.staff ? (l.staff.designation ?? "Staff") : l.student?.section ? `Student · ${l.student.section.schoolClass.label}` : "Student"}</span>
                        </td>
                        <td className="whitespace-nowrap">
                          {fmtDate(l.startDate)}
                          {l.endDate > l.startDate ? ` to ${fmtDate(l.endDate)}` : ""}
                          <span className="block text-xs text-muted">
                            {days(l.startDate, l.endDate)} day{days(l.startDate, l.endDate) === 1 ? "" : "s"}
                          </span>
                        </td>
                        <td className="max-w-xs text-sm text-muted">{l.reason}</td>
                        <td>
                          <Badge value={l.status === "APPROVED" ? "ACTIVE" : l.status === "REJECTED" ? "UNPAID" : "PENDING"} label={l.status === "APPROVED" ? "Approved" : l.status === "REJECTED" ? "Declined" : "Waiting"} />
                          {l.decidedBy && l.status !== "PENDING" && <span className="mt-1 block text-xs text-muted">by {l.decidedBy}</span>}
                        </td>
                        <td>
                          <div className="flex justify-end gap-1.5">
                            {mayDecide && l.status === "PENDING" && (
                              <form action={decideLeave} className="flex gap-1.5">
                                <input type="hidden" name="id" value={l.id} />
                                <Submit className="p-btn-primary !py-1.5 text-xs" name="status" value="APPROVED">
                                  Approve
                                </Submit>
                                <Submit className="p-btn-ghost !py-1.5 text-xs" name="status" value="REJECTED">
                                  Decline
                                </Submit>
                              </form>
                            )}
                            {mayDecide && l.status !== "PENDING" && (
                              <form action={decideLeave}>
                                <input type="hidden" name="id" value={l.id} />
                                <Submit className="text-xs font-semibold text-sky-600 hover:underline" name="status" value="PENDING">
                                  Reopen
                                </Submit>
                              </form>
                            )}
                            {own && l.status === "PENDING" && (
                              <form action={withdrawLeave}>
                                <input type="hidden" name="id" value={l.id} />
                                <Submit className="text-xs font-semibold text-red-600 hover:underline" confirm="Withdraw this leave request?">
                                  Withdraw
                                </Submit>
                              </form>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableWrap>
          ) : (
            <Empty title="No leave requests" hint="Requests from staff, students and parents appear here." />
          )}
        </Card>

        <Card title={colleagues.length ? "Add a leave request" : "Request leave"}>
          {mine || colleagues.length ? (
            <ActionForm action={requestLeave} className="space-y-3 p-5">
              {colleagues.length > 0 && (
                <label className="block">
                  <span className="p-label">For</span>
                  <select name="staffId" defaultValue={mine?.id ?? ""} className="p-input">
                    {colleagues.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.id === mine?.id ? " (me)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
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
          ) : (
            <p className="p-5 text-sm text-muted">Your account has no staff profile in this school, so you cannot request leave here.</p>
          )}
        </Card>
      </div>
    </>
  );
}
