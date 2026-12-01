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

  return (
    <>
      <PageTitle title="Notices" sub={record.school.name} />
      <Card>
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
