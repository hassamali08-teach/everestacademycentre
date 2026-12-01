import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, KeyRound, Mail, Phone, Plus, Printer } from "lucide-react";
import { FileLink } from "@/components/portal/file-link";
import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle, TableWrap, fmtDate, fmtMoney } from "@/components/portal/kit";
import { StudentForm } from "@/components/portal/student-form";
import { Submit } from "@/components/portal/submit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { classOptions } from "@/lib/options";
import { workContext } from "@/lib/school";
import { createStudentLogin, saveStudent, setStudentStatus } from "../../actions";
import { deleteDocument, uploadDocument } from "../../office-actions";

export const metadata = { title: "Student" };

export default async function StudentPage({ params }: PageProps<"/portal/students/[id]">) {
  const user = await requireStaff("view_students");
  const { schoolId } = await workContext(user);
  const id = Number((await params).id);
  const s = id
    ? await db.student.findFirst({
        where: { id, schoolId },
        include: { session: true, section: { include: { schoolClass: true } }, subjects: { include: { subject: true } }, documents: { orderBy: { id: "asc" } }, invoices: { orderBy: { dateIssued: "desc" }, include: { payments: true } }, user: true, parent: true },
      })
    : null;
  if (!s) notFound();
  const canEdit = can(user, "edit_students");
  const due = s.invoices.filter((i) => i.status !== "CANCELLED").reduce((t, i) => t + Number(i.amount) - Number(i.discount) - i.payments.reduce((p, x) => p + Number(x.amount), 0), 0);
  const others = s.dob ? await db.student.findMany({ where: { schoolId, name: s.name, dob: s.dob, NOT: { id: s.id } }, include: { session: true }, orderBy: { session: { startDate: "desc" } } }) : [];

  return (
    <>
      <Link href="/portal/students" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-navy-900">
        <ArrowLeft className="size-4" /> Students
      </Link>
      <PageTitle title={s.name} sub={`${s.session.label} · ${s.section ? `${s.section.schoolClass.label} · ${s.section.label}` : "No class"} · Enrollment ${s.enrollmentNumber ?? "not assigned"}`}>
        <Badge value={s.status} />
        {canEdit && (
          <form action={setStudentStatus} className="flex items-center gap-2">
            <input type="hidden" name="id" value={s.id} />
            <select name="status" defaultValue={s.status} aria-label="Change status" className="p-input !w-auto !py-2">
              {["ACTIVE", "INACTIVE", "GRADUATED", "TRANSFERRED"].map((v) => (
                <option key={v} value={v}>
                  {v[0] + v.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
            <Submit className="p-btn-ghost">Update</Submit>
          </form>
        )}
      </PageTitle>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {canEdit ? (
            <StudentForm
              action={saveStudent}
              classes={await classOptions(schoolId)}
              values={{
                id: s.id,
                name: s.name,
                email: s.email,
                phone: s.phone,
                gender: s.gender,
                dob: s.dob?.toISOString().slice(0, 10) ?? null,
                address: s.address,
                city: s.city,
                state: s.state,
                country: s.country,
                studentType: s.studentType,
                rollNumber: s.rollNumber,
                fatherName: s.fatherName,
                fatherPhone: s.fatherPhone,
                parentEmail: s.parentEmail,
                motherName: s.motherName,
                motherPhone: s.motherPhone,
                previousSchool: s.previousSchool,
                note: s.note,
                classId: s.section?.classId ?? null,
                sectionId: s.sectionId,
                subjectIds: s.subjects.map((x) => x.subjectId),
              }}
            />
          ) : (
            <Card title="Courses">
              <ul className="divide-y divide-line">
                {s.subjects.map(({ subject }) => (
                  <li key={subject.id} className="px-5 py-3 text-sm">
                    <span className="font-semibold text-navy-900">{subject.code}</span> {subject.label}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {can(user, "view_invoices") && (
            <Card
              title="Invoices"
              action={
                can(user, "add_invoices") && (
                  <Link href={`/portal/invoices/new?student=${s.id}`} className="p-btn-ghost !py-1.5 text-xs">
                    <Plus className="size-3.5" /> New invoice
                  </Link>
                )
              }
            >
              {s.invoices.length ? (
                <TableWrap>
                  <table className="p-table">
                    <thead>
                      <tr>
                        <th>No.</th>
                        <th>For</th>
                        <th>Issued</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {s.invoices.map((i) => (
                        <tr key={i.id}>
                          <td>
                            <Link href={`/portal/invoices/${i.id}`} className="font-mono text-xs font-semibold text-sky-600 hover:underline">
                              {i.number}
                            </Link>
                          </td>
                          <td>{i.label}</td>
                          <td className="whitespace-nowrap">{fmtDate(i.dateIssued)}</td>
                          <td>{fmtMoney(Number(i.amount) - Number(i.discount))}</td>
                          <td>
                            <Badge value={i.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              ) : (
                <Empty title="No invoices yet" />
              )}
            </Card>
          )}
        </div>

        <aside className="space-y-6">
          <Card title="At a glance">
            <dl className="divide-y divide-line text-sm">
              {[
                ["Admission no.", s.admissionNumber ?? "—"],
                ["Admitted", fmtDate(s.admissionDate)],
                ["Date of birth", fmtDate(s.dob)],
                ["Balance due", fmtMoney(due)],
                ["Applied online", s.appliedOnline ? "Yes" : "No"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-5 py-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium text-navy-900">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="space-y-2 border-t border-line px-5 py-4 text-sm">
              {s.email && (
                <a href={`mailto:${s.email}`} className="flex items-center gap-2 break-all text-sky-600 hover:underline">
                  <Mail className="size-4 shrink-0" /> {s.email}
                </a>
              )}
              {s.phone && (
                <a href={`tel:${s.phone}`} className="flex items-center gap-2 text-sky-600 hover:underline">
                  <Phone className="size-4 shrink-0" /> {s.phone}
                </a>
              )}
            </div>
          </Card>

          {canEdit && (
            <Card title="Portal logins">
              <div className="space-y-5 p-5">
                {(["student", "parent"] as const).map((kind) => {
                  const account = kind === "student" ? s.user : s.parent;
                  return (
                    <div key={kind}>
                      <p className="flex items-center gap-2 text-sm font-semibold capitalize text-navy-900">
                        <KeyRound className="size-4 text-gold-500" /> {kind} login
                      </p>
                      {account ? (
                        <p className="mt-1 break-all text-sm text-muted">
                          {account.email} · {account.isActive ? "active" : "switched off"}
                        </p>
                      ) : (
                        <ActionForm action={createStudentLogin} className="mt-2 space-y-2">
                          <input type="hidden" name="id" value={s.id} />
                          <input type="hidden" name="kind" value={kind} />
                          <input name="email" type="email" required placeholder="Email" defaultValue={kind === "student" ? (s.email ?? "") : ""} className="p-input" aria-label={`${kind} email`} />
                          <input name="password" type="password" minLength={8} placeholder="Temporary password (8+ characters)" className="p-input" aria-label={`${kind} password`} autoComplete="new-password" />
                          <Submit className="p-btn-ghost w-full">Create {kind} login</Submit>
                        </ActionForm>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          <Card title="Print">
            <div className="grid gap-2 p-5">
              {[
                ["ID card", `/print/id-card/${s.id}`],
                ["Enrolment certificate", `/print/certificate/${s.id}`],
                ["Completion certificate", `/print/certificate/${s.id}?type=completion`],
                ["Report card", `/print/report-card/${s.id}`],
              ].map(([label, href]) => (
                <a key={label} href={href} className="p-btn-ghost w-full !justify-start">
                  <Printer className="size-4" /> {label}
                </a>
              ))}
            </div>
          </Card>

          <Card title="Documents">
            <div className="space-y-3 p-5">
              {s.documents.length ? (
                s.documents.map((d) => (
                  <div key={d.id} className="space-y-1.5">
                    <p className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
                      {d.kind} <span className="font-normal normal-case tracking-normal">{fmtDate(d.uploadedAt)}</span>
                    </p>
                    <div className="flex items-center gap-2">
                      <FileLink kind="document" id={d.id} name={d.fileName} bytes={d.size} />
                      {canEdit && (
                        <form action={deleteDocument}>
                          <input type="hidden" name="id" value={d.id} />
                          <Submit className="text-xs font-semibold text-red-600 hover:underline" confirm={`Delete ${d.fileName}? This cannot be undone.`}>
                            Delete
                          </Submit>
                        </form>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted">No documents on file.</p>
              )}
              {canEdit && (
                <ActionForm action={uploadDocument} className="space-y-2 border-t border-line pt-4">
                  <input type="hidden" name="studentId" value={s.id} />
                  <select name="kind" className="p-input" aria-label="Document type">
                    {["ID document", "Transcript", "Proof of address", "Other"].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <input name="file" type="file" required accept=".pdf,.png,.jpg,.jpeg,.webp" className="p-input !py-2 text-sm" aria-label="File" />
                  <Submit className="p-btn-ghost w-full">Add document</Submit>
                  <p className="text-xs text-muted">PDF, JPG or PNG, up to 6 MB. Stored privately.</p>
                </ActionForm>
              )}
            </div>
          </Card>

          {others.length > 0 && (
            <Card title="Other sessions">
              <ul className="divide-y divide-line">
                {others.map((o) => (
                  <li key={o.id}>
                    <Link href={`/portal/students/${o.id}`} className="flex items-center justify-between px-5 py-3 text-sm hover:bg-ice/60">
                      <span className="font-medium text-navy-900">{o.session.label}</span>
                      <Badge value={o.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}
