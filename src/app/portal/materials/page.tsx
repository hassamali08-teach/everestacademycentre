import { redirect } from "next/navigation";
import { FileLink, WebLink } from "@/components/portal/file-link";
import { ActionForm } from "@/components/portal/form";
import { Card, Empty, PageTitle, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { ACCEPT, ACCEPT_LABEL, MAX_UPLOAD_LABEL } from "@/lib/files";
import { workContext } from "@/lib/school";
import { canEditTeaching, canViewTeaching, manageableSubjects, subjectName, subjectScope } from "@/lib/teaching";
import { deleteMaterial, saveMaterial } from "../teaching-actions";

export const metadata = { title: "Study materials" };

export default async function MaterialsPage({ searchParams }: PageProps<"/portal/materials">) {
  const user = await requireStaff();
  if (!canViewTeaching(user)) redirect("/portal?denied=1");
  const { schoolId } = await workContext(user);
  const subjects = await manageableSubjects(user, schoolId);
  const picked = Number((await searchParams).subject) || 0;
  const subjectId = subjects.some((s) => s.id === picked) ? picked : 0;
  const rows = await db.studyMaterial.findMany({ where: { subject: subjectScope(user, schoolId), ...(subjectId ? { subjectId } : {}) }, orderBy: { createdAt: "desc" }, take: 200, include: { subject: true } });
  const edit = canEditTeaching(user);

  return (
    <>
      <PageTitle title="Study materials" sub="Files and links shared with the students of each subject">
        <form className="flex items-center gap-2">
          <select name="subject" defaultValue={subjectId || ""} aria-label="Subject" className="p-input !w-auto max-w-60">
            <option value="">All subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {subjectName(s)}
              </option>
            ))}
          </select>
          <button className="p-btn-ghost">Show</button>
        </form>
      </PageTitle>

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <Card>
          {rows.length ? (
            <ul className="divide-y divide-line">
              {rows.map((m) => (
                <li key={m.id} className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="rounded-full bg-navy-900 px-2.5 py-1 text-[0.7rem] font-bold tracking-wide text-white">{m.subject.code ?? m.subject.label}</span>
                      Shared {fmtDate(m.createdAt)}
                    </p>
                    <h2 className="mt-2 font-semibold tracking-tight text-navy-900">{m.title}</h2>
                    {m.description && <p className="mt-1 max-w-2xl whitespace-pre-line text-sm text-muted">{m.description}</p>}
                    <p className="mt-3 flex flex-wrap gap-2">
                      {m.fileName && <FileLink kind="material" id={m.id} name={m.fileName} bytes={m.size} />}
                      {m.url && <WebLink url={m.url} />}
                    </p>
                  </div>
                  {edit && (
                    <form action={deleteMaterial}>
                      <input type="hidden" name="id" value={m.id} />
                      <Submit className="text-xs font-semibold text-red-600 hover:underline" confirm={`Remove "${m.title}"? Students will no longer see it.`}>
                        Remove
                      </Submit>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="Nothing shared yet" hint={edit ? "Share a file or a link with the form." : "Materials shared by teachers will appear here."} />
          )}
        </Card>

        {edit && (
          <Card title="Share a material" className="self-start">
            {subjects.length ? (
              <ActionForm action={saveMaterial} className="space-y-3 p-5">
                <label className="block">
                  <span className="p-label">Subject</span>
                  <select name="subjectId" required defaultValue={subjectId || ""} className="p-input">
                    <option value="" disabled>
                      Choose a subject
                    </option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {subjectName(s)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="p-label">Title</span>
                  <input name="title" required maxLength={200} placeholder="e.g. Unit 3 formula sheet" className="p-input" />
                </label>
                <label className="block">
                  <span className="p-label">Note for students (optional)</span>
                  <textarea name="description" rows={3} className="p-input" />
                </label>
                <label className="block">
                  <span className="p-label">Upload a file</span>
                  <input name="file" type="file" accept={ACCEPT} className="p-input file:mr-3 file:rounded-full file:border-0 file:bg-ice file:px-3 file:py-1 file:text-xs file:font-semibold" />
                  <span className="mt-1 block text-xs text-muted">
                    {ACCEPT_LABEL}, up to {MAX_UPLOAD_LABEL}.
                  </span>
                </label>
                <label className="block">
                  <span className="p-label">Or paste a link</span>
                  <input name="url" type="url" placeholder="https://" className="p-input" />
                </label>
                <Submit>Share with students</Submit>
              </ActionForm>
            ) : (
              <Empty title="No subjects assigned to you" hint="Ask an administrator to assign your subjects under Classes & subjects." />
            )}
          </Card>
        )}
      </div>
    </>
  );
}
