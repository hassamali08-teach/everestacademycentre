import { Video } from "lucide-react";
import { ActionForm } from "@/components/portal/form";
import { Card, Empty, PageTitle } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { can, isAdmin, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { manageableSubjects, subjectName, subjectScope } from "@/lib/teaching";
import { deleteLiveClass, saveLiveClass } from "../module-actions";

export const metadata = { title: "Live classes" };

const classTime = (d: Date) => new Intl.DateTimeFormat("en-CA", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Toronto", timeZoneName: "short" }).format(d);

export default async function LiveClasses() {
  const user = await requireStaff();
  const teacher = isAdmin(user) || user.role === "TEACHER";
  if (!teacher && !can(user, "view_live_classes")) {
    return (
      <Card>
        <Empty title="You do not have access to live classes" />
      </Card>
    );
  }
  const { schoolId } = await workContext(user);
  const mayAdd = teacher || can(user, "add_live_classes");
  const mayDelete = teacher || can(user, "delete_live_classes");
  const now = new Date();
  const [subjects, rows] = await Promise.all([
    manageableSubjects(user, schoolId),
    db.liveClass.findMany({ where: { subject: subjectScope(user, schoolId), startsAt: { gte: new Date(now.getTime() - 30 * 86400000) } }, include: { subject: true }, orderBy: { startsAt: "asc" }, take: 300 }),
  ]);
  const ends = (r: (typeof rows)[number]) => r.startsAt.getTime() + r.durationMin * 60000;
  const upcoming = rows.filter((r) => ends(r) >= now.getTime());
  const past = rows.filter((r) => ends(r) < now.getTime()).reverse();

  const list = (items: typeof rows, live: boolean) => (
    <ul className="divide-y divide-line">
      {items.map((r) => {
        const on = r.startsAt.getTime() - 10 * 60000 <= now.getTime() && ends(r) >= now.getTime();
        return (
          <li key={r.id} className={`flex flex-wrap items-center gap-4 px-5 py-4 ${live ? "" : "opacity-70"}`}>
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
            {live && (
              <a href={r.url} target="_blank" rel="noreferrer noopener" className="p-btn-ghost !py-1.5">
                Open meeting
              </a>
            )}
            {mayDelete && (
              <form action={deleteLiveClass}>
                <input type="hidden" name="id" value={r.id} />
                <Submit className="text-xs font-semibold text-red-600 hover:underline" confirm={`Delete the live class "${r.title}"?`}>
                  Delete
                </Submit>
              </form>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <PageTitle title="Live classes" sub="Schedule an online class with a Zoom, Google Meet or Teams link. Students of the subject see it in their portal and join with one click." />
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card title="Upcoming">{upcoming.length ? list(upcoming, true) : <Empty title="No live classes scheduled" hint="Create a meeting in Zoom, Meet or Teams, then paste its link here." />}</Card>
          {past.length > 0 && <Card title="Last 30 days">{list(past, false)}</Card>}
        </div>
        {mayAdd && (
          <Card title="Schedule a live class" className="self-start">
            {subjects.length ? (
              <ActionForm action={saveLiveClass} className="space-y-3 p-5">
                <label className="block">
                  <span className="p-label">Subject</span>
                  <select name="subjectId" required defaultValue="" className="p-input">
                    <option value="">Select subject</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {subjectName(s)} · {s.schoolClass.label} ({s._count.students})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="p-label">Title</span>
                  <input name="title" required maxLength={200} placeholder="Unit 3 review" className="p-input" />
                </label>
                <div className="grid grid-cols-[1fr_7rem] gap-3">
                  <label className="block">
                    <span className="p-label">Starts (Toronto time)</span>
                    <input name="startsAt" type="datetime-local" required className="p-input" />
                  </label>
                  <label className="block">
                    <span className="p-label">Minutes</span>
                    <input name="durationMin" type="number" min={10} max={480} step={5} defaultValue={60} className="p-input" />
                  </label>
                </div>
                <label className="block">
                  <span className="p-label">Meeting link</span>
                  <input name="url" type="url" required placeholder="https://" className="p-input" />
                </label>
                <Submit className="p-btn-primary w-full">Schedule class</Submit>
              </ActionForm>
            ) : (
              <p className="p-5 text-sm text-muted">No subjects are assigned to you yet. Ask the office to assign your subjects under Classes & subjects.</p>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
