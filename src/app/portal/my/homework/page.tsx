import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { Badge, Card, Empty, PageTitle, fmtDate } from "@/components/portal/kit";
import { db } from "@/lib/db";
import { myRecord } from "../shared";

export const metadata = { title: "Homework" };

export default async function MyHomework({ searchParams }: PageProps<"/portal/my/homework">) {
  const { record, switcher, missing, user } = await myRecord(searchParams, "/portal/my/homework");
  if (!record) return missing;
  const subjectIds = (await db.studentSubject.findMany({ where: { studentId: record.id }, select: { subjectId: true } })).map((s) => s.subjectId);
  const rows = await db.homework.findMany({
    where: { subjectId: { in: subjectIds } },
    orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
    include: { subject: true, submissions: { where: { studentId: record.id } } },
  });
  const today = new Date().toISOString().slice(0, 10);
  const state = (h: (typeof rows)[number]) => {
    const s = h.submissions[0];
    if (s?.reviewedAt) return { value: "PAID", label: "Reviewed" };
    if (s) return { value: "IN_PROGRESS", label: "Handed in" };
    if (h.dueDate && h.dueDate.toISOString().slice(0, 10) < today) return { value: "UNPAID", label: "Overdue" };
    return { value: "PENDING", label: "To do" };
  };
  const todo = rows.filter((h) => !h.submissions.length).length;

  return (
    <>
      <PageTitle title="Homework" sub={`${record.name} · ${record.session.label} · ${todo} to hand in`}>
        {switcher}
      </PageTitle>
      {rows.length ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {rows.map((h) => {
            const s = state(h);
            return (
              <Link key={h.id} href={`/portal/my/homework/${h.id}?record=${record.id}`} className="p-card group flex flex-col p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-chip sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-navy-900 px-2.5 py-1 text-[0.7rem] font-bold tracking-wide text-white">{h.subject.code ?? h.subject.label}</span>
                  <Badge value={s.value} label={s.label} />
                </div>
                <h2 className="mt-3 text-lg font-semibold tracking-tight text-navy-900">{h.title}</h2>
                {h.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{h.description}</p>}
                <p className="mt-auto flex items-center justify-between pt-5 text-sm">
                  <span className="flex items-center gap-1.5 text-muted">
                    <CalendarDays className="size-4" /> {h.dueDate ? `Due ${fmtDate(h.dueDate)}` : "No due date"}
                  </span>
                  <span className="flex items-center gap-1.5 font-semibold text-navy-900">
                    {h.submissions[0]?.mark ? `Mark: ${h.submissions[0].mark}` : user.role === "STUDENT" && !h.submissions.length ? "Hand in" : "Open"} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
                  </span>
                </p>
              </Link>
            );
          })}
        </div>
      ) : (
        <Card>
          <Empty title="No homework right now" hint="Homework set by your teachers will appear here." />
        </Card>
      )}
    </>
  );
}
