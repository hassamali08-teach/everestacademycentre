import { ActionForm } from "@/components/portal/form";
import { Card, Empty, PageTitle } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { addEvent, deleteEvent } from "../module-actions";

export const metadata = { title: "Events" };

const part = (d: Date, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-CA", { ...opts, timeZone: "UTC" }).format(d);

export default async function Events() {
  const user = await requireStaff("view_events");
  const { schoolId } = await workContext(user);
  const today = new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date())}T00:00:00Z`);
  const events = await db.event.findMany({ where: { schoolId }, orderBy: { date: "asc" }, take: 300 });
  const upcoming = events.filter((e) => e.date >= today);
  const past = events.filter((e) => e.date < today).reverse().slice(0, 30);

  const list = (rows: typeof events, faded = false) => (
    <ul className="divide-y divide-line">
      {rows.map((e) => (
        <li key={e.id} className={`flex items-start gap-4 px-5 py-4 ${faded ? "opacity-70" : ""}`}>
          <div className="w-14 shrink-0 rounded-2xl bg-ice py-2 text-center leading-none">
            <span className="block text-[0.65rem] font-bold uppercase tracking-wider text-sky-600">{part(e.date, { month: "short" })}</span>
            <span className="mt-1 block text-xl font-semibold text-navy-900">{part(e.date, { day: "numeric" })}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-navy-900">{e.title}</p>
            <p className="text-xs text-muted">{part(e.date, { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
            {e.body && <p className="mt-1.5 whitespace-pre-line text-sm text-muted">{e.body}</p>}
          </div>
          {can(user, "delete_events") && (
            <form action={deleteEvent}>
              <input type="hidden" name="id" value={e.id} />
              <Submit className="text-xs font-semibold text-red-600 hover:underline" confirm={`Delete the event "${e.title}"?`}>
                Delete
              </Submit>
            </form>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <PageTitle title="Events" sub="School calendar. Students and parents see upcoming events on their Notices page." />
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card title="Upcoming">{upcoming.length ? list(upcoming) : <Empty title="No upcoming events" hint="Add an exam day, holiday, parent meeting or deadline." />}</Card>
          {past.length > 0 && <Card title="Past events">{list(past, true)}</Card>}
        </div>
        {can(user, "add_events") && (
          <Card title="Add an event" className="self-start">
            <ActionForm action={addEvent} className="space-y-3 p-5">
              <label className="block">
                <span className="p-label">Title</span>
                <input name="title" required maxLength={200} className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Date</span>
                <input name="date" type="date" required className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Details (optional)</span>
                <textarea name="body" rows={4} maxLength={2000} className="p-input" />
              </label>
              <Submit className="p-btn-primary w-full">Add event</Submit>
            </ActionForm>
          </Card>
        )}
      </div>
    </>
  );
}
