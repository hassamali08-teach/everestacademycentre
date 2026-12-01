import { Card, Empty, PageTitle } from "@/components/portal/kit";
import { db } from "@/lib/db";
import { myRecord } from "../shared";

export const metadata = { title: "My courses" };

export default async function MyCourses({ searchParams }: PageProps<"/portal/my/courses">) {
  const { record, switcher, missing } = await myRecord(searchParams, "/portal/my/courses");
  if (!record) return missing;
  const rows = await db.studentSubject.findMany({
    where: { studentId: record.id },
    include: { subject: { include: { teachers: { include: { staff: true } }, homework: { orderBy: { createdAt: "desc" }, take: 3 }, materials: { orderBy: { createdAt: "desc" }, take: 3 } } } },
    orderBy: { subject: { code: "asc" } },
  });

  return (
    <>
      <PageTitle title="Courses" sub={`${record.name} · ${record.session.label}`}>
        {switcher}
      </PageTitle>
      {rows.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map(({ subject }) => (
            <Card key={subject.id}>
              <div className="bg-gradient-to-br from-navy-900 to-navy-700 p-5 text-white">
                <p className="font-semibold tracking-tight text-3xl">{subject.code ?? subject.label}</p>
                {subject.code && <p className="mt-1 text-sm text-white/75">{subject.label}</p>}
              </div>
              <dl className="space-y-3 p-5 text-sm">
                <div>
                  <dt className="text-xs text-muted">Teacher</dt>
                  <dd className="font-medium text-navy-900">{subject.teachers.map((t) => t.staff.name).join(", ") || "To be assigned"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Homework</dt>
                  <dd className="text-muted">{subject.homework.length ? subject.homework.map((h) => h.title).join(", ") : "Nothing set yet"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Study materials</dt>
                  <dd className="text-muted">
                    {subject.materials.length
                      ? subject.materials.map((m) =>
                          m.url ? (
                            <a key={m.id} href={m.url} className="mr-2 text-sky-600 hover:underline" rel="noreferrer" target="_blank">
                              {m.title}
                            </a>
                          ) : (
                            <span key={m.id} className="mr-2">
                              {m.title}
                            </span>
                          ),
                        )
                      : "Nothing shared yet"}
                  </dd>
                </div>
              </dl>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <Empty title="No courses on this record" hint="Ask the school office to add your courses for this session." />
        </Card>
      )}
    </>
  );
}
