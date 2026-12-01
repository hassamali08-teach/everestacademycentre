import Link from "next/link";
import { KeyRound, Mail, Upload, Users } from "lucide-react";
import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle, TableWrap, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { requireAdmin } from "@/lib/auth";
import { mailSettings } from "@/lib/mail";
import { workContext } from "@/lib/school";
import { INVITE_DAYS, loginsWithoutPassword, parentLoginPlan, studentLoginPlan } from "@/lib/student-logins";
import { createLogins, createParents, importParents, sendInvitations } from "./actions";

export const metadata = { title: "Student & parent logins" };

const s = (n: number) => (n === 1 ? "" : "s");

export default async function StudentLogins() {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  const [active, everyone, parents, allParents, waiting, mail] = await Promise.all([studentLoginPlan(schoolId, false), studentLoginPlan(schoolId, true), parentLoginPlan(schoolId, false), parentLoginPlan(schoolId, true), loginsWithoutPassword(schoolId), mailSettings(schoolId)]);
  const stats: [string, number, string][] = [
    ["Students with a login", active.withLogin, "text-emerald-700"],
    ["Parents with a login", parents.withLogin, "text-emerald-700"],
    ["Ready to create", active.ready.length + parents.ready.length, "text-navy-900"],
    ["Waiting for a password", waiting.length, waiting.length ? "text-amber-700" : "text-navy-900"],
  ];
  const attention = [...everyone.skipped.map((g) => ({ ...g, kind: "Student" })), ...allParents.skipped.map((g) => ({ ...g, kind: "Parent" }))];

  return (
    <>
      <PageTitle title="Student & parent logins" sub="Create portal logins for many people at once, then invite them to choose a password." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, value, tone]) => (
          <div key={label} className="p-card p-5">
            <p className="text-xs text-muted">{label}</p>
            <p className={`mt-1 text-4xl font-semibold tracking-tight ${tone}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Student logins">
          <div className="space-y-4 p-5 sm:p-6">
            <p className="flex items-start gap-3 text-sm text-muted">
              <KeyRound className="mt-0.5 size-4 shrink-0 text-gold-500" />
              <span>Each student gets one login, using the email address on their record. All their sessions are linked to it. No password is set, so nobody can sign in until the student chooses one.</span>
            </p>
            <ActionForm action={createLogins} className="space-y-4">
              <label className="flex items-start gap-2.5 text-sm text-navy-900">
                <input type="checkbox" name="includeInactive" className="mt-0.5 size-4 accent-navy-900" />
                <span>
                  Also include inactive and graduated students
                  <span className="block text-xs text-muted">{everyone.ready.length - active.ready.length} more</span>
                </span>
              </label>
              <Submit confirm="Create logins for these students? You can switch any account off later under Accounts & roles.">
                Create {active.ready.length} student login{s(active.ready.length)}
              </Submit>
            </ActionForm>
          </div>
        </Card>

        <Card title="Parent logins">
          <div className="space-y-4 p-5 sm:p-6">
            <p className="flex items-start gap-3 text-sm text-muted">
              <Users className="mt-0.5 size-4 shrink-0 text-gold-500" />
              <span>
                Each parent email on a student record gets one login, linked to all of that parent&rsquo;s children. {parents.missing} active student{s(parents.missing)} {parents.missing === 1 ? "has" : "have"} no parent email yet: add it on the student page, or import a list below.
              </span>
            </p>
            <ActionForm action={createParents} className="space-y-4">
              <label className="flex items-start gap-2.5 text-sm text-navy-900">
                <input type="checkbox" name="includeInactive" className="mt-0.5 size-4 accent-navy-900" />
                <span>
                  Also include parents of inactive and graduated students
                  <span className="block text-xs text-muted">{allParents.ready.length - parents.ready.length} more</span>
                </span>
              </label>
              <Submit confirm="Create logins for these parents? You can switch any account off later under Accounts & roles.">
                Create {parents.ready.length} parent login{s(parents.ready.length)}
              </Submit>
            </ActionForm>
          </div>
        </Card>

        <Card title="Import parent emails">
          <div className="space-y-4 p-5 sm:p-6">
            <p className="flex items-start gap-3 text-sm text-muted">
              <Upload className="mt-0.5 size-4 shrink-0 text-sky-600" />
              <span>
                Two columns: the student&rsquo;s <b>enrollment number</b> (or the student&rsquo;s own email), then the <b>parent&rsquo;s email</b>. Copy the two columns from Excel or Google Sheets and paste them here, or upload a .csv file. Importing again replaces the parent email saved earlier.
              </span>
            </p>
            <ActionForm action={importParents} className="space-y-3">
              <label className="block">
                <span className="p-label">Paste the list</span>
                <textarea name="list" rows={5} placeholder={"000123, parent@example.com\n000124, another.parent@example.com"} className="p-input font-mono text-[0.85rem]" />
              </label>
              <label className="block">
                <span className="p-label">Or upload a .csv file</span>
                <input name="file" type="file" accept=".csv,.txt" className="p-input !py-2 text-sm" />
              </label>
              <Submit className="p-btn-ghost">Save parent emails</Submit>
            </ActionForm>
          </div>
        </Card>

        <Card title="Send the invitations">
          <div className="space-y-4 p-5 sm:p-6">
            <p className="flex items-start gap-3 text-sm text-muted">
              <Mail className="mt-0.5 size-4 shrink-0 text-sky-600" />
              <span>
                Every student and parent login without a password gets an email with a private link to choose one. The link works once and lasts {INVITE_DAYS} days. You can press this again later; it only writes to people who still have no password.
              </span>
            </p>
            {mail ? (
              <ActionForm action={sendInvitations}>
                <Submit confirm={`Email an invitation to ${waiting.length} ${waiting.length === 1 ? "person" : "people"}?`}>
                  Send {waiting.length} invitation{s(waiting.length)}
                </Submit>
              </ActionForm>
            ) : (
              <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                The school&rsquo;s mail account is not connected yet, so invitations cannot be sent.{" "}
                <Link href="/portal/settings/email" className="font-semibold underline">
                  Open Email settings
                </Link>
                . Until then you can set a password for one person by hand under Accounts & roles.
              </p>
            )}
          </div>
        </Card>
      </div>

      {(attention.length > 0 || everyone.noEmail.length > 0) && (
        <Card title={`Needs your attention (${attention.length + everyone.noEmail.length})`} className="mt-6">
          <p className="border-b border-line px-5 py-3 text-sm text-muted">These did not get a login. Correct the email address on the student page, then press the create button again.</p>
          <TableWrap>
            <table className="p-table">
              <thead>
                <tr>
                  <th>Login for</th>
                  <th>Email</th>
                  <th>Students</th>
                  <th>Why it was skipped</th>
                </tr>
              </thead>
              <tbody>
                {attention.map((g) => (
                  <tr key={`${g.kind}-${g.email}`}>
                    <td>{g.kind}</td>
                    <td className="break-all font-mono text-xs">{g.email}</td>
                    <td>{g.names.join(", ")}</td>
                    <td className="text-muted">{g.reason}</td>
                  </tr>
                ))}
                {everyone.noEmail.map((st) => (
                  <tr key={st.id}>
                    <td>Student</td>
                    <td className="text-muted">—</td>
                    <td>
                      <Link href={`/portal/students/${st.id}`} className="text-sky-600 hover:underline">
                        {st.name}
                      </Link>
                    </td>
                    <td className="text-muted">No valid email address on the record</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </Card>
      )}

      <Card title={`Waiting for a password (${waiting.length})`} className="mt-6">
        {waiting.length ? (
          <TableWrap>
            <table className="p-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Login</th>
                  <th>Sign-in email</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {waiting.map((w) => (
                  <tr key={w.id}>
                    <td>
                      <span className="font-semibold text-navy-900">{w.name}</span>
                      {w.role === "PARENT" && w.children.length > 0 && <span className="block text-xs text-muted">Parent of {[...new Set(w.children.map((c) => c.name))].join(", ")}</span>}
                    </td>
                    <td>
                      <Badge value={w.role === "PARENT" ? "IN_PROGRESS" : "ACTIVE"} label={w.role === "PARENT" ? "Parent" : "Student"} />
                    </td>
                    <td className="break-all">{w.email}</td>
                    <td className="whitespace-nowrap">{fmtDate(w.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        ) : (
          <Empty title="Nobody is waiting" hint="People appear here after their login is created, and leave the list once they have chosen a password." />
        )}
      </Card>
    </>
  );
}
