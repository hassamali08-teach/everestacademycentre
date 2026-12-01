import { Badge, Card, Empty, PageTitle, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { updateInquiry } from "../actions";

export const metadata = { title: "Inquiries" };

export default async function Inquiries() {
  const user = await requireStaff("view_inquiries");
  const { schoolId } = await workContext(user);
  const rows = await db.inquiry.findMany({ where: { schoolId }, orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 200 });
  const canEdit = can(user, "edit_inquiries");

  return (
    <>
      <PageTitle title="Inquiries" sub="Messages sent through the website contact form" />
      {rows.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((r) => (
            <Card key={r.id}>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-navy-900">{r.name}</p>
                    <p className="break-all text-sm">
                      <a href={`mailto:${r.email}`} className="text-sky-600 hover:underline">
                        {r.email}
                      </a>
                      {r.phone ? ` · ${r.phone}` : ""}
                    </p>
                  </div>
                  <Badge value={r.status} />
                </div>
                <p className="mt-1 text-xs text-muted">
                  {fmtDate(r.createdAt)}
                  {r.topic ? ` · ${r.topic}` : ""}
                </p>
                <p className="mt-3 whitespace-pre-line text-sm text-ink/85">{r.message}</p>
              </div>
              {canEdit && (
                <form action={updateInquiry} className="flex flex-wrap gap-2 border-t border-line bg-ice/50 p-4">
                  <input type="hidden" name="id" value={r.id} />
                  <input name="note" defaultValue={r.note ?? ""} placeholder="Office note" aria-label="Office note" className="p-input min-w-40 flex-1 !py-2" />
                  <select name="status" defaultValue={r.status} aria-label="Status" className="p-input !w-auto !py-2">
                    <option value="NEW">New</option>
                    <option value="IN_PROGRESS">In progress</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                  <Submit className="p-btn-ghost !py-2">Save</Submit>
                </form>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <Empty title="No inquiries yet" hint="Messages from the website contact form will appear here." />
        </Card>
      )}
    </>
  );
}
