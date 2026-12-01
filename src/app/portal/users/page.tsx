import type { Prisma, UserRole } from "@prisma/client";
import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle, TableWrap, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { roleLabel } from "@/lib/nav";
import { workContext } from "@/lib/school";
import { createUser, resetPassword, setUserActive } from "../actions";

export const metadata = { title: "Accounts & roles" };

export default async function Users({ searchParams }: PageProps<"/portal/users">) {
  const actor = await requireAdmin();
  const { schoolId } = await workContext(actor);
  const resetId = String((await searchParams).reset ?? "");
  const superAdmin = actor.role === "SUPER_ADMIN";
  // School admins see the people of their own school; super admins also see other super admins.
  const scope: Prisma.UserWhereInput = {
    OR: [{ staff: { some: { schoolId } } }, { students: { some: { schoolId } } }, { children: { some: { schoolId } } }, ...(superAdmin ? [{ role: "SUPER_ADMIN" as UserRole }] : [])],
  };
  const [users, roles, unlinked] = await Promise.all([
    db.user.findMany({ where: scope, orderBy: [{ isActive: "desc" }, { role: "asc" }, { name: "asc" }], include: { staff: { where: { schoolId }, include: { staffRole: true } } } }),
    db.staffRole.findMany({ where: { schoolId }, orderBy: { name: "asc" }, include: { _count: { select: { staff: true } } } }),
    db.staff.findMany({ where: { schoolId, userId: null, isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const creatable: UserRole[] = superAdmin ? ["TEACHER", "STAFF", "ACCOUNTANT", "ADMIN", "SUPER_ADMIN"] : ["TEACHER", "STAFF", "ACCOUNTANT"];
  const resetting = users.find((u) => u.id === resetId);
  const off = users.filter((u) => !u.isActive).length;

  return (
    <>
      <PageTitle title="Accounts & roles" sub={`${users.length} accounts · ${off} switched off`} />
      {off > 0 && (
        <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Accounts carried over from the old WordPress administrators are switched off until you review them. Switch on only the people who should have full access.
        </p>
      )}
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card>
            {users.length ? (
              <TableWrap>
                <table className="p-table">
                  <thead>
                    <tr>
                      <th>Person</th>
                      <th>Access</th>
                      <th>Last sign-in</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <span className="font-semibold text-navy-900">{u.name}</span>
                          <span className="block break-all text-xs text-muted">{u.email}</span>
                        </td>
                        <td>
                          {roleLabel[u.role]}
                          {u.staff[0]?.staffRole && <span className="block text-xs text-muted">{u.staff[0].staffRole.name}</span>}
                        </td>
                        <td className="whitespace-nowrap">{u.lastLoginAt ? fmtDate(u.lastLoginAt) : <span className="text-muted">Never</span>}</td>
                        <td>
                          <Badge value={u.isActive ? "ACTIVE" : "INACTIVE"} label={u.isActive ? "on" : "off"} />
                        </td>
                        <td>
                          {(superAdmin || !["SUPER_ADMIN", "ADMIN"].includes(u.role)) && u.id !== actor.id && (
                            <span className="flex items-center justify-end gap-3 whitespace-nowrap">
                              <a href={`/portal/users?reset=${u.id}`} className="text-xs font-semibold text-sky-600 hover:underline">
                                Set password
                              </a>
                              <form action={setUserActive}>
                                <input type="hidden" name="id" value={u.id} />
                                <input type="hidden" name="active" value={u.isActive ? "0" : "1"} />
                                <Submit className={`text-xs font-semibold hover:underline ${u.isActive ? "text-red-600" : "text-emerald-700"}`} confirm={u.isActive ? `Switch off ${u.name}'s account? They will not be able to sign in.` : undefined}>
                                  {u.isActive ? "Switch off" : "Switch on"}
                                </Submit>
                              </form>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            ) : (
              <Empty title="No accounts yet" />
            )}
          </Card>

          <Card title="Staff roles">
            <ul className="grid gap-px bg-line sm:grid-cols-2">
              {roles.map((r) => (
                <li key={r.id} className="bg-white px-5 py-4">
                  <p className="font-semibold text-navy-900">{r.name}</p>
                  <p className="text-xs text-muted">
                    {r.permissions.length} permissions · {r._count.staff} staff
                  </p>
                </li>
              ))}
            </ul>
            <p className="border-t border-line px-5 py-3 text-xs text-muted">Roles and their permissions were carried over from the old system. Student and parent logins are created from each student’s page.</p>
          </Card>
        </div>

        <div className="space-y-6">
          {resetting && (
            <Card title={`Set password: ${resetting.name}`}>
              <ActionForm action={resetPassword} className="space-y-3 p-5">
                <input type="hidden" name="id" value={resetting.id} />
                <label className="block">
                  <span className="p-label">New password</span>
                  <input name="password" type="password" minLength={8} required autoComplete="new-password" className="p-input" />
                </label>
                <div className="flex gap-2">
                  <Submit>Save password</Submit>
                  <a href="/portal/users" className="p-btn-ghost">
                    Close
                  </a>
                </div>
              </ActionForm>
            </Card>
          )}
          <Card title="Create a staff account">
            <ActionForm action={createUser} className="space-y-3 p-5">
              <label className="block">
                <span className="p-label">Full name</span>
                <input name="name" required className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Email</span>
                <input name="email" type="email" required className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Access level</span>
                <select name="role" className="p-input">
                  {creatable.map((r) => (
                    <option key={r} value={r}>
                      {roleLabel[r]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="p-label">Staff role (permissions)</span>
                <select name="staffRoleId" className="p-input" defaultValue="">
                  <option value="">None</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
              {unlinked.length > 0 && (
                <label className="block">
                  <span className="p-label">Link to existing staff profile</span>
                  <select name="staffId" className="p-input" defaultValue="">
                    <option value="">Create a new profile</option>
                    {unlinked.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="block">
                <span className="p-label">Temporary password</span>
                <input name="password" type="password" minLength={8} required autoComplete="new-password" className="p-input" />
              </label>
              <Submit>Create account</Submit>
            </ActionForm>
          </Card>
        </div>
      </div>
    </>
  );
}
