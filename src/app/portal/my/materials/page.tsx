import { FileLink, WebLink } from "@/components/portal/file-link";
import { Card, Empty, PageTitle, fmtDate } from "@/components/portal/kit";
import { db } from "@/lib/db";
import { subjectName } from "@/lib/teaching";
import { myRecord } from "../shared";

export const metadata = { title: "Study materials" };

export default async function MyMaterials({ searchParams }: PageProps<"/portal/my/materials">) {
  const { record, switcher, missing } = await myRecord(searchParams, "/portal/my/materials");
  if (!record) return missing;
  const subjects = await db.subject.findMany({
    where: { students: { some: { studentId: record.id } } },
    orderBy: [{ code: "asc" }, { label: "asc" }],
    include: { materials: { orderBy: { createdAt: "desc" } } },
  });
  const total = subjects.reduce((t, s) => t + s.materials.length, 0);

  return (
    <>
      <PageTitle title="Study materials" sub={`${record.name} · ${record.session.label} · ${total} item${total === 1 ? "" : "s"}`}>
        {switcher}
      </PageTitle>
      {total ? (
        <div className="space-y-6">
          {subjects
            .filter((s) => s.materials.length)
            .map((s) => (
              <Card key={s.id} title={subjectName(s)}>
                <ul className="divide-y divide-line">
                  {s.materials.map((m) => (
                    <li key={m.id} className="p-5 sm:p-6">
                      <h3 className="font-semibold tracking-tight text-navy-900">{m.title}</h3>
                      {m.description && <p className="mt-1 max-w-2xl whitespace-pre-line text-sm text-muted">{m.description}</p>}
                      <p className="mt-3 flex flex-wrap items-center gap-2">
                        {m.fileName && <FileLink kind="material" id={m.id} name={m.fileName} bytes={m.size} />}
                        {m.url && <WebLink url={m.url} />}
                        <span className="text-xs text-muted">Shared {fmtDate(m.createdAt)}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
        </div>
      ) : (
        <Card>
          <Empty title="Nothing shared yet" hint="Files and links from your teachers will appear here." />
        </Card>
      )}
    </>
  );
}
