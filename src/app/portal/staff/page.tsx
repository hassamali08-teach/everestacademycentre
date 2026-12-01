import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle, TableWrap, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { saveStaff } from "../actions";

export const metadata = { title: "Staff" };

export default async function StaffPage({ searchParams }: PageProps<"/portal/staff">) {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  const editId = Number((await searchParams).edit) || 0;
  const [staff, roles] = await Promise.all([
    db.staff.findMany({ where: { schoolId }, orderBy: [{ isActive: "desc" }, { name: "asc" }], include: { staffRole: true, user: true, _count: { select: { subjects: true } } } }),
    db.staffRole.findMany({ where: { schoolId }, orderBy: { name: "asc" } }),
  ]);
  const editing = staff.find((s) => s.id === editId);

  return (
    <>
      <PageTitle title="Staff" sub={`${staff.filter((s) => s.isActive).length} active of ${staff.length}`} />
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card>
          {staff.length ? (
            <TableWrap>
              <table className="p-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Subjects</th>
                    <th>Joined</th>
                    <th>Login</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {staff.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <span className="font-semibold text-navy-900">{s.name}</span>
                        <span className="block text-xs text-muted">{s.designation ?? s.email ?? ""}</span>
                      </td>
                      <td>{s.staffRole?.name ?? (s.user?.role === "ADMIN" ? "Administrator" : "—")}</td>
                      <td>{s._count.subjects}</td>
                      <td className="whitespace-nowrap">{fmtDate(s.joiningDate)}</td>
                      <td className="text-xs">{s.user ? s.user.email : <span className="text-muted">No login</span>}</td>
                      <td>
                        <Badge value={s.isActive ? "ACTIVE" : "INACTIVE"} />
                      </td>
                      <td>
                        <a href={`/portal/staff?edit=${s.id}`} className="text-sm font-semibold text-sky-600 hover:underline">
                          Edit
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          ) : (
            <Empty title="No staff yet" hint="Add your first staff member with the form." />
          )}
        </Card>

        <Card title={editing ? `Edit ${editing.name}` : "Add staff member"}>
          <ActionForm action={saveStaff} key={editing?.id ?? "new"} className="space-y-3 p-5">
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <label className="block">
              <span className="p-label">Full name</span>
              <input name="name" required defaultValue={editing?.name ?? ""} className="p-input" />
            </label>
            <label className="block">
              <span className="p-label">Email</span>
              <input name="email" type="email" defaultValue={editing?.email ?? ""} className="p-input" />
            </label>
            <label className="block">
              <span className="p-label">Phone</span>
              <input name="phone" defaultValue={editing?.phone ?? ""} className="p-input" />
            </label>
            <label className="block">
              <span className="p-label">Role</span>
              <select name="staffRoleId" defaultValue={editing?.staffRoleId ?? ""} className="p-input">
                <option value="">No role</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="p-label">Job title</span>
              <input name="designation" defaultValue={editing?.designation ?? ""} className="p-input" />
            </label>
            <label className="block">
              <span className="p-label">Qualifications</span>
              <input name="qualification" defaultValue={editing?.qualification ?? ""} className="p-input" />
            </label>
            <label className="block">
              <span className="p-label">Joining date</span>
              <input name="joiningDate" type="date" defaultValue={editing?.joiningDate?.toISOString().slice(0, 10) ?? ""} className="p-input" />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="hidden" name="isActive" value="off" />
              <input type="checkbox" name="isActive" value="on" defaultChecked={editing?.isActive ?? true} className="size-4 accent-navy-900" /> Active
            </label>
            <div className="flex gap-2 pt-1">
              <Submit>{editing ? "Save changes" : "Add staff member"}</Submit>
              {editing && (
                <a href="/portal/staff" className="p-btn-ghost">
                  Cancel
                </a>
              )}
            </div>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
