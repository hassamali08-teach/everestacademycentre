import { ActionForm } from "@/components/portal/form";
import { Card, Empty, PageTitle } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { KNOWN_PERMISSIONS, PERMISSION_GROUPS } from "@/lib/permissions";
import { workContext } from "@/lib/school";
import { deleteRole, saveRole } from "../module-actions";

export const metadata = { title: "Roles & permissions" };

export default async function Roles() {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  const roles = await db.staffRole.findMany({ where: { schoolId }, orderBy: { name: "asc" }, include: { _count: { select: { staff: true } } } });

  return (
    <>
      <PageTitle title="Roles & permissions" sub="A role is a set of permissions. Give each staff member a role on the Staff page. Administrators can always do everything." />
      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="space-y-4">
          {roles.length ? (
            roles.map((role) => {
              const have = new Set(role.permissions);
              const shown = role.permissions.filter((p) => KNOWN_PERMISSIONS.has(p)).length;
              return (
                <details key={role.id} className="p-card group overflow-hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 hover:bg-ice/50">
                    <span>
                      <span className="block text-lg font-semibold tracking-tight text-navy-900">{role.name}</span>
                      <span className="block text-sm text-muted">
                        {shown} of {KNOWN_PERMISSIONS.size} permissions · {role._count.staff} staff
                      </span>
                    </span>
                    <span className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-navy-900 group-open:hidden">Edit</span>
                    <span className="hidden rounded-full bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white group-open:inline">Close</span>
                  </summary>
                  <div className="border-t border-line">
                    <ActionForm action={saveRole} className="space-y-5 p-5">
                      <input type="hidden" name="id" value={role.id} />
                      <label className="block max-w-sm">
                        <span className="p-label">Role name</span>
                        <input name="name" required maxLength={60} defaultValue={role.name} className="p-input" />
                      </label>
                      <div className="grid gap-5 md:grid-cols-2">
                        {PERMISSION_GROUPS.map((g) => (
                          <fieldset key={g.title} className="rounded-2xl border border-line p-4">
                            <legend className="px-1.5 text-sm font-semibold text-navy-900">{g.title}</legend>
                            <div className="space-y-2">
                              {g.items.map(([name, label]) => (
                                <label key={name} className="flex cursor-pointer items-start gap-2.5 text-sm text-ink/85">
                                  <input type="checkbox" name="permissions" value={name} defaultChecked={have.has(name)} className="mt-0.5 size-4 accent-navy-900" />
                                  {label}
                                </label>
                              ))}
                            </div>
                          </fieldset>
                        ))}
                      </div>
                      <Submit>Save {role.name}</Submit>
                    </ActionForm>
                    {role._count.staff === 0 && (
                      <form action={deleteRole} className="border-t border-line px-5 py-3">
                        <input type="hidden" name="id" value={role.id} />
                        <Submit className="text-sm font-semibold text-red-600 hover:underline" confirm={`Delete the role "${role.name}"?`}>
                          Delete this role
                        </Submit>
                      </form>
                    )}
                  </div>
                </details>
              );
            })
          ) : (
            <Card>
              <Empty title="No roles yet" hint="Create the first role with the form on the right." />
            </Card>
          )}
        </div>

        <Card title="New role" className="self-start">
          <ActionForm action={saveRole} className="space-y-3 p-5">
            <label className="block">
              <span className="p-label">Role name</span>
              <input name="name" required maxLength={60} placeholder="For example: Front desk" className="p-input" />
            </label>
            <Submit className="p-btn-primary w-full">Create role</Submit>
            <p className="text-xs text-muted">A new role starts with no permissions. Open it in the list to tick what it may do. A role can only be deleted while no staff member has it.</p>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
