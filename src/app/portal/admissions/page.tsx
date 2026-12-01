import Link from "next/link";
import { Check, X } from "lucide-react";
import { FileLink } from "@/components/portal/file-link";
import { Card, Empty, PageTitle, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { setStudentStatus } from "../actions";

export const metadata = { title: "Admissions" };

export default async function Admissions() {
  const user = await requireStaff("manage_admissions");
  const { schoolId } = await workContext(user);
  const pending = await db.student.findMany({
    where: { schoolId, status: "PENDING" },
    orderBy: { createdAt: "asc" },
    include: { session: true, section: { include: { schoolClass: true } }, subjects: { include: { subject: true } }, documents: true },
  });

  return (
    <>
      <PageTitle title="Admissions" sub="Applications and course orders from the website. Approving one admits the student and assigns their numbers.">
        <Link href="/portal/students/new" className="p-btn-primary">
          Admit manually
        </Link>
      </PageTitle>
      {pending.length ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {pending.map((s) => (
            <Card key={s.id}>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link href={`/portal/students/${s.id}`} className="font-semibold tracking-tight text-xl text-navy-900 hover:underline">
                      {s.name}
                    </Link>
                    <p className="text-sm text-muted">
                      Applied {fmtDate(s.createdAt)} · {s.session.label}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[0.68rem] font-bold text-amber-800">Waiting</span>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  {[
                    ["Class", s.section ? `${s.section.schoolClass.label} · ${s.section.label}` : "—"],
                    ["Type", s.studentType ?? "—"],
                    ["Email", s.email ?? "—"],
                    ["Phone", s.phone ?? "—"],
                    ["Country", s.country ?? "—"],
                    ["Heard from", s.heardFrom ?? "—"],
                  ].map(([k, v]) => (
                    <div key={k} className="min-w-0">
                      <dt className="text-xs text-muted">{k}</dt>
                      <dd className="truncate font-medium text-navy-900">{v}</dd>
                    </div>
                  ))}
                </dl>
                {s.subjects.length > 0 && (
                  <p className="mt-4 flex flex-wrap gap-1.5">
                    {s.subjects.map(({ subject }) => (
                      <span key={subject.id} className="rounded-full bg-ice px-2.5 py-1 text-xs font-semibold text-navy-800">
                        {subject.code ?? subject.label}
                      </span>
                    ))}
                  </p>
                )}
                {s.documents.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {s.documents.map((d) => (
                      <FileLink key={d.id} kind="document" id={d.id} name={`${d.kind}: ${d.fileName}`} bytes={d.size} />
                    ))}
                  </div>
                )}
                {s.note && <p className="mt-4 rounded-2xl bg-ice px-3.5 py-2.5 text-sm text-ink/80">{s.note}</p>}
              </div>
              <div className="flex gap-2 border-t border-line bg-ice/50 p-4">
                <form action={setStudentStatus} className="flex-1">
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="status" value="ACTIVE" />
                  <Submit className="p-btn-primary w-full">
                    <Check className="size-4" /> Approve and admit
                  </Submit>
                </form>
                <form action={setStudentStatus}>
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="status" value="INACTIVE" />
                  <Submit className="p-btn-danger" confirm={`Decline the application from ${s.name}?`}>
                    <X className="size-4" /> Decline
                  </Submit>
                </form>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <Empty title="No applications are waiting" hint="New applications from the website registration form will appear here." />
        </Card>
      )}
    </>
  );
}
