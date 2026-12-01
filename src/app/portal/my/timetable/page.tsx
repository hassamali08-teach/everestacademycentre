import { Card, Empty, PageTitle } from "@/components/portal/kit";
import { TimetableGrid } from "@/components/portal/timetable";
import { db } from "@/lib/db";
import { myRecord } from "../shared";

export const metadata = { title: "Timetable" };

export default async function MyTimetable({ searchParams }: PageProps<"/portal/my/timetable">) {
  const { record, switcher, missing } = await myRecord(searchParams, "/portal/my/timetable");
  if (!record) return missing;
  const routines = record.sectionId ? await db.routine.findMany({ where: { sectionId: record.sectionId }, include: { subject: true, staff: true } }) : [];

  return (
    <>
      <PageTitle title="Timetable" sub={`${record.name} · ${record.section ? `${record.section.schoolClass.label} · ${record.section.label}` : "No class"} · ${record.session.label}`}>
        {switcher}
      </PageTitle>
      <Card>
        {routines.length ? (
          <TimetableGrid
            slots={routines.map((r) => ({
              id: r.id,
              day: r.day,
              startTime: r.startTime,
              endTime: r.endTime,
              room: r.room,
              title: r.subject.code ?? r.subject.label,
              sub: [r.subject.code ? r.subject.label : null, r.staff?.name].filter(Boolean).join(" · "),
            }))}
          />
        ) : (
          <Empty title="No timetable published yet" hint="Courses are self-paced. Scheduled live sessions will appear here when your school adds them." />
        )}
      </Card>
    </>
  );
}
