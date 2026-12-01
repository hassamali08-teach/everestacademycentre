import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { createNotice, toggleNotice } from "../actions";

export const metadata = { title: "Notices" };

export default async function Notices() {
  const user = await requireStaff("view_notices");
  const { schoolId } = await workContext(user);
  const notices = await db.notice.findMany({ where: { schoolId }, orderBy: { createdAt: "desc" }, take: 100 });

  return (
    <>
      <PageTitle title="Notices" sub="Shown on the dashboards of the people you choose" />
      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <Card>
          {notices.length ? (
            <ul className="divide-y divide-line">
              {notices.map((n) => (
                <li key={n.id} className="flex items-start justify-between gap-4 px-5 py-4">
                  <div className="min-w-0">
                    <p className="font-semibold text-navy-900">{n.title}</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-muted">{n.body}</p>
                    <p className="mt-2 text-xs text-muted">
                      {fmtDate(n.createdAt)} · for {n.audience === "all" ? "everyone" : n.audience}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <Badge value={n.isActive ? "ACTIVE" : "INACTIVE"} label={n.isActive ? "showing" : "hidden"} />
                    {can(user, "edit_notices") && (
                      <form action={toggleNotice}>
                        <input type="hidden" name="id" value={n.id} />
                        <Submit className="text-xs font-semibold text-sky-600 hover:underline">{n.isActive ? "Hide" : "Show again"}</Submit>
                      </form>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No notices yet" hint="Publish your first notice with the form." />
          )}
        </Card>
        {can(user, "add_notices") && (
          <Card title="Publish a notice" className="self-start">
            <ActionForm action={createNotice} className="space-y-3 p-5">
              <label className="block">
                <span className="p-label">Title</span>
                <input name="title" required className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Message</span>
                <textarea name="body" required rows={5} className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Who should see it</span>
                <select name="audience" className="p-input">
                  <option value="all">Everyone</option>
                  <option value="students">Students</option>
                  <option value="parents">Parents</option>
                  <option value="staff">Staff</option>
                </select>
              </label>
              <Submit>Publish</Submit>
            </ActionForm>
          </Card>
        )}
      </div>
    </>
  );
}
