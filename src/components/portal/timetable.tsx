import type { ReactNode } from "react";
import { DAYS } from "@/lib/days";

export type Slot = { id: number; day: number; startTime: string; endTime: string; room: string | null; title: string; sub?: string; action?: ReactNode };

/** Weekly timetable: one column per day that has classes. */
export function TimetableGrid({ slots }: { slots: Slot[] }) {
  const days = [1, 2, 3, 4, 5, 6, 7].filter((d) => d <= 5 || slots.some((s) => s.day === d));
  return (
    <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-5">
      {days.map((d) => {
        const list = slots.filter((s) => s.day === d).sort((a, b) => a.startTime.localeCompare(b.startTime));
        return (
          <div key={d} className="rounded-2xl bg-ice/60 p-3">
            <p className="mb-2 px-1 text-[0.8rem] font-semibold text-muted">{DAYS[d]}</p>
            {list.length ? (
              <ul className="space-y-2">
                {list.map((s) => (
                  <li key={s.id} className="rounded-xl border border-line bg-white p-3 text-sm shadow-card">
                    <p className="font-semibold text-navy-900">{s.title}</p>
                    {s.sub && <p className="text-xs text-muted">{s.sub}</p>}
                    <p className="mt-1.5 text-xs font-medium text-sky-600">
                      {s.startTime}–{s.endTime}
                      {s.room ? ` · Room ${s.room}` : ""}
                    </p>
                    {s.action}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-1 py-3 text-xs text-muted">No classes</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
