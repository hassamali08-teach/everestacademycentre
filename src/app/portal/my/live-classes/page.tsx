import { Video } from "lucide-react";
import { Card, Empty, PageTitle } from "@/components/portal/kit";
import { db } from "@/lib/db";
import { familySubjectIds, subjectName } from "@/lib/teaching";
import { myRecord } from "../shared";

export const metadata = { title: "Live classes" };

const classTime = (d: Date) => new Intl.DateTimeFormat("en-CA", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Toronto", timeZoneName: "short" }).format(d);

export default async function MyLiveClasses({ searchParams }: PageProps<"/portal/my/live-classes">) {
  const { records, missing, user } = await myRecord(searchParams, "/portal/my/live-classes");
  if (!records.length) return missing;
  const { subjectIds } = await familySubjectIds(user);
  const now = new Date();
  const rows = await db.liveClass.findMany({ where: { subjectId: { in: subjectIds }, startsAt: { gte: new Date(now.getTime() - 8 * 3600000) } }, include: { subject: true }, orderBy: { startsAt: "asc" }, take: 100 });
  const upcoming = rows.filter((r) => r.startsAt.getTime() + r.durationMin * 60000 >= now.getTime());

  return (
    <>
      <PageTitle title="Live classes" sub="Online classes scheduled by your teachers. Times are shown in Toronto time." />
      <Card>
        {upcoming.length ? (
          <ul className="divide-y divide-line">
            {upcoming.map((r) => {
              const on = r.startsAt.getTime() - 10 * 60000 <= now.getTime();
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-full ${on ? "bg-emerald-100 text-emerald-700" : "bg-ice text-navy-900"}`}>
                    <Video className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-navy-900">
                      {r.title}
                      {on && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[0.68rem] font-bold text-emerald-700">On now</span>}
                    </p>
                    <p className="text-sm text-muted">
                      {subjectName(r.subject)} · {classTime(r.startsAt)} · {r.durationMin} min
                    </p>
                  </div>
                  <a href={r.url} target="_blank" rel="noreferrer noopener" className={on ? "p-btn-primary" : "p-btn-ghost"}>
                    {on ? "Join now" : "Open link"}
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty title="No live classes scheduled" hint="When a teacher schedules an online class for one of your courses, it appears here with a join button." />
        )}
      </Card>
    </>
  );
}
