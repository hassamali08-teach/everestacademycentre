import { Card, Empty, PageTitle, fmtDate } from "@/components/portal/kit";
import { db } from "@/lib/db";
import { myRecord } from "../shared";

export const metadata = { title: "Notices" };

export default async function MyNotices({ searchParams }: PageProps<"/portal/my/notices">) {
  const { record, missing, user } = await myRecord(searchParams, "/portal/my/notices");
  if (!record) return missing;
  const notices = await db.notice.findMany({
    where: { schoolId: record.schoolId, isActive: true, audience: { in: ["all", user.role === "PARENT" ? "parents" : "students"] } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const today = new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date())}T00:00:00Z`);
  const events = await db.event.findMany({ where: { schoolId: record.schoolId, date: { gte: today } }, orderBy: { date: "asc" }, take: 20 });

  return (
    <>
      <PageTitle title="Notices & events" sub={record.school.name} />
      {events.length > 0 && (
        <Card title="Upcoming events" className="mb-6">
          <ul className="divide-y divide-line">
            {events.map((e) => (
              <li key={e.id} className="flex items-start gap-4 px-5 py-4">
                <div className="w-14 shrink-0 rounded-2xl bg-ice py-2 text-center leading-none">
                  <span className="block text-[0.65rem] font-bold uppercase tracking-wider text-sky-600">{new Intl.DateTimeFormat("en-CA", { month: "short", timeZone: "UTC" }).format(e.date)}</span>
                  <span className="mt-1 block text-xl font-semibold text-navy-900">{e.date.getUTCDate()}</span>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-navy-900">{e.title}</p>
                  <p className="text-xs text-muted">{fmtDate(e.date)}</p>
                  {e.body && <p className="mt-1.5 whitespace-pre-line text-sm text-muted">{e.body}</p>}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card title={events.length ? "Notices" : undefined}>
        {notices.length ? (
          <ul className="divide-y divide-line">
            {notices.map((n) => (
              <li key={n.id} className="px-5 py-4">
                <p className="font-semibold text-navy-900">{n.title}</p>
                <p className="mt-1 whitespace-pre-line text-sm text-muted">{n.body}</p>
                <p className="mt-2 text-xs text-muted">{fmtDate(n.createdAt)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="No notices yet" />
        )}
      </Card>
    </>
  );
}
