import { ActionForm } from "@/components/portal/form";
import { Card, Empty, PageTitle } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { saveStaffAttendance } from "../module-actions";

export const metadata = { title: "Staff attendance" };

const OPTIONS = [
  ["PRESENT", "Present"],
  ["LATE", "Late"],
  ["ABSENT", "Absent"],
  ["EXCUSED", "On leave"],
] as const;

export default async function StaffAttendance({ searchParams }: PageProps<"/portal/staff-attendance">) {
  const user = await requireStaff("view_staff_attendance");
  const { schoolId } = await workContext(user);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date());
  const asked = String((await searchParams).date ?? "");
  const dateText = /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked <= today ? asked : today;
  const date = new Date(`${dateText}T00:00:00Z`);
  const monthStart = new Date(`${dateText.slice(0, 7)}-01T00:00:00Z`);
  const monthEnd = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 1));

  const [staff, marked, month, leave] = await Promise.all([
    db.staff.findMany({ where: { schoolId, isActive: true }, orderBy: { name: "asc" }, include: { staffRole: true } }),
    db.staffAttendance.findMany({ where: { date, staff: { schoolId } } }),
    db.staffAttendance.groupBy({ by: ["staffId", "status"], where: { staff: { schoolId }, date: { gte: monthStart, lt: monthEnd } }, _count: { _all: true } }),
    db.leave.findMany({ where: { schoolId, staffId: { not: null }, status: "APPROVED", startDate: { lte: date }, endDate: { gte: date } } }),
  ]);
  const byStaff = new Map(marked.map((m) => [m.staffId, m.status]));
  const onLeave = new Set(leave.map((l) => l.staffId));
  const tally = (staffId: number, status: string) => month.find((m) => m.staffId === staffId && m.status === status)?._count._all ?? 0;
  const canTake = can(user, "take_staff_attendance");
  const monthName = new Intl.DateTimeFormat("en-CA", { month: "long", year: "numeric", timeZone: "UTC" }).format(date);

  return (
    <>
      <PageTitle title="Staff attendance" sub={`${marked.length} of ${staff.length} marked for this day`}>
        <form className="flex items-center gap-2">
          <input type="date" name="date" defaultValue={dateText} max={today} aria-label="Date" className="p-input !w-auto" />
          <button className="p-btn-ghost">Show</button>
        </form>
      </PageTitle>

      <Card>
        {staff.length ? (
          <ActionForm action={saveStaffAttendance}>
            <input type="hidden" name="date" value={dateText} />
            <div className="overflow-x-auto">
              <table className="p-table">
                <thead>
                  <tr>
                    <th>Staff member</th>
                    <th>Status</th>
                    <th className="whitespace-nowrap">{monthName}</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((s) => {
                    const current = byStaff.get(s.id) ?? (onLeave.has(s.id) ? "EXCUSED" : "PRESENT");
                    return (
                      <tr key={s.id}>
                        <td>
                          <span className="font-semibold text-navy-900">{s.name}</span>
                          <span className="block text-xs text-muted">
                            {s.designation ?? s.staffRole?.name ?? "Staff"}
                            {onLeave.has(s.id) ? " · approved leave today" : ""}
                          </span>
                        </td>
                        <td>
                          <div className="flex flex-wrap gap-1.5">
                            {OPTIONS.map(([value, label]) => (
                              <label key={value} className="cursor-pointer">
                                <input type="radio" name={`s-${s.id}`} value={value} defaultChecked={current === value} disabled={!canTake} className="peer sr-only" />
                                <span className="inline-block rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink/70 transition peer-checked:border-navy-900 peer-checked:bg-navy-900 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-sky-400">{label}</span>
                              </label>
                            ))}
                          </div>
                        </td>
                        <td className="whitespace-nowrap text-xs text-muted">
                          {tally(s.id, "PRESENT") + tally(s.id, "LATE")} present · {tally(s.id, "ABSENT")} absent · {tally(s.id, "EXCUSED")} leave
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {canTake && (
              <div className="flex items-center gap-3 border-t border-line p-4">
                <Submit>Save attendance</Submit>
                <p className="text-sm text-muted">Everyone not yet marked is set to Present until you change it.</p>
              </div>
            )}
          </ActionForm>
        ) : (
          <Empty title="No active staff" hint="Add staff members under Staff first." />
        )}
      </Card>
    </>
  );
}
