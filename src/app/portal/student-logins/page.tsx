import Link from "next/link";
import { KeyRound, Mail } from "lucide-react";
import { ActionForm } from "@/components/portal/form";
import { Card, Empty, PageTitle, TableWrap, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { requireAdmin } from "@/lib/auth";
import { mailSettings } from "@/lib/mail";
import { workContext } from "@/lib/school";
import { INVITE_DAYS, loginsWithoutPassword, studentLoginPlan } from "@/lib/student-logins";
import { createLogins, sendInvitations } from "./actions";

export const metadata = { title: "Student logins" };

export default async function StudentLogins() {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  const [active, everyone, waiting, mail] = await Promise.all([studentLoginPlan(schoolId, false), studentLoginPlan(schoolId, true), loginsWithoutPassword(schoolId), mailSettings(schoolId)]);
  const stats: [string, number, string][] = [
    ["Students with a login", active.withLogin, "text-emerald-700"],
    ["Active students ready for a login", active.ready.length, "text-navy-900"],
    ["Logins waiting for a password", waiting.length, waiting.length ? "text-amber-700" : "text-navy-900"],
  ];

  return (
    <>
      <PageTitle title="Student logins" sub="Create portal logins for many students at once, then invite them to choose a password." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {stats.map(([label, value, tone]) => (
          <div key={label} className="p-card p-5">
            <p className="text-xs text-muted">{label}</p>
            <p className={`mt-1 text-4xl font-semibold tracking-tight ${tone}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Step 1 · Create the logins">
          <div className="space-y-4 p-5 sm:p-6">
            <p className="flex items-start gap-3 text-sm text-muted">
              <KeyRound className="mt-0.5 size-4 shrink-0 text-gold-500" />
              <span>Each student gets one login, using the email address on their record. All their sessions are linked to it. No password is set, so nobody can sign in until the student chooses one in step 2.</span>
            </p>
            <ActionForm action={createLogins} className="space-y-4">
              <label className="flex items-start gap-2.5 text-sm text-navy-900">
                <input type="checkbox" name="includeInactive" className="mt-0.5 size-4 accent-navy-900" />
                <span>
                  Also include inactive and graduated students
                  <span className="block text-xs text-muted">{everyone.ready.length - active.ready.length} more</span>
                </span>
              </label>
              <Submit confirm="Create logins for these students? You can switch any account off later under Accounts & roles.">Create {active.ready.length} login{active.ready.length === 1 ? "" : "s"}</Submit>
            </ActionForm>
          </div>
        </Card>

        <Card title="Step 2 · Send the invitations">
          <div className="space-y-4 p-5 sm:p-6">
            <p className="flex items-start gap-3 text-sm text-muted">
              <Mail className="mt-0.5 size-4 shrink-0 text-sky-600" />
              <span>
                Every login without a password gets an email with a private link to choose one. The link works once and lasts {INVITE_DAYS} days. You can press this again later; it only writes to students who still have no password.
              </span>
            </p>
            {mail ? (
              <ActionForm action={sendInvitations}>
                <Submit confirm={`Email an invitation to ${waiting.length} student${waiting.length === 1 ? "" : "s"}?`}>
                  Send {waiting.length} invitation{waiting.length === 1 ? "" : "s"}
                </Submit>
              </ActionForm>
            ) : (
              <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                The school&rsquo;s mail account is not connected yet, so invitations cannot be sent.{" "}
                <Link href="/portal/settings/email" className="font-semibold underline">
                  Open Email settings
                </Link>
                . Until then you can set a password for one student by hand under Accounts & roles.
              </p>
            )}
          </div>
        </Card>
      </div>

      {(everyone.skipped.length > 0 || everyone.noEmail.length > 0) && (
        <Card title={`Needs your attention (${everyone.skipped.length + everyone.noEmail.length})`} className="mt-6">
          <p className="border-b border-line px-5 py-3 text-sm text-muted">These students did not get a login. Give each student their own email address on the student page, then run step 1 again.</p>
          <TableWrap>
            <table className="p-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Students</th>
                  <th>Why it was skipped</th>
                </tr>
              </thead>
              <tbody>
                {everyone.skipped.map((g) => (
                  <tr key={g.email}>
                    <td className="break-all font-mono text-xs">{g.email}</td>
                    <td>{g.names.join(", ")}</td>
                    <td className="text-muted">{g.reason}</td>
                  </tr>
                ))}
                {everyone.noEmail.map((s) => (
                  <tr key={s.id}>
                    <td className="text-muted">—</td>
                    <td>
                      <Link href={`/portal/students/${s.id}`} className="text-sky-600 hover:underline">
                        {s.name}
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
                  <th>Student</th>
                  <th>Sign-in email</th>
                  <th>Login created</th>
                </tr>
              </thead>
              <tbody>
                {waiting.map((w) => (
                  <tr key={w.id}>
                    <td className="font-semibold text-navy-900">{w.name}</td>
                    <td className="break-all">{w.email}</td>
                    <td className="whitespace-nowrap">{fmtDate(w.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        ) : (
          <Empty title="Nobody is waiting" hint="Students appear here after step 1, and leave the list once they have chosen a password." />
        )}
      </Card>
    </>
  );
}
