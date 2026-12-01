import { Lock, Mail } from "lucide-react";
import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle, TableWrap } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { disconnectEmail, saveEmail, sendTestEmail } from "./actions";

export const metadata = { title: "Email settings" };

const kinds: Record<string, string> = {
  "application-received": "Application received",
  "application-office": "New application (office copy)",
  "inquiry-office": "Website message (office copy)",
  "invoice-issued": "Invoice issued",
  "payment-receipt": "Payment receipt",
  "homework-set": "Homework set",
  "homework-marked": "Homework reviewed",
  "password-reset": "Password reset",
  "course-order": "Course order",
  "account-invite": "Portal invitation",
  test: "Test email",
};

export default async function EmailSettings() {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  const [school, s, log] = await Promise.all([db.school.findUnique({ where: { id: schoolId } }), db.emailSetting.findUnique({ where: { schoolId } }), db.emailLog.findMany({ where: { schoolId }, orderBy: { id: "desc" }, take: 30 })]);
  const when = (d: Date) => new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Toronto" }).format(d);

  return (
    <>
      <PageTitle title="Email settings" sub={`Connect a mail account so ${school?.name ?? "the school"} can send notifications and password reset links.`}>
        <Badge value={s?.enabled ? "ACTIVE" : s ? "PENDING" : "INACTIVE"} label={s?.enabled ? "Sending" : s ? "Saved, switched off" : "Not connected"} />
      </PageTitle>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card title="Mail account (SMTP)">
          <div className="space-y-5 p-5 sm:p-6">
            <p className="flex items-start gap-3 text-sm text-muted">
              <Lock className="mt-0.5 size-4 shrink-0 text-sky-600" />
              <span>
                Use the SMTP details from your email provider. For Gmail or Google Workspace: server <b>smtp.gmail.com</b>, port <b>587</b>, your full address as the username, and an <b>app password</b> (not your normal password). The login is checked before anything is saved, and the password is stored encrypted.
              </span>
            </p>
            <ActionForm action={saveEmail} className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="p-label">Mail server</span>
                <input name="host" required defaultValue={s?.host ?? ""} placeholder="smtp.gmail.com" className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Port</span>
                <select name="port" defaultValue={s?.port ?? 587} className="p-input">
                  <option value="587">587 (recommended)</option>
                  <option value="465">465</option>
                  <option value="2525">2525</option>
                  <option value="25">25</option>
                </select>
              </label>
              <label className="block">
                <span className="p-label">Username</span>
                <input name="username" autoComplete="off" defaultValue={s?.username ?? ""} placeholder="office@yourschool.com" className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Password {s?.passwordHint && <span className="font-normal text-muted">(saved, ending {s.passwordHint})</span>}</span>
                <input name="password" type="password" autoComplete="new-password" placeholder={s?.passwordEnc ? "Leave empty to keep the saved password" : ""} className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Send emails from</span>
                <input name="fromEmail" type="email" required defaultValue={s?.fromEmail ?? ""} placeholder="office@yourschool.com" className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Sender name</span>
                <input name="fromName" defaultValue={s?.fromName ?? school?.name ?? ""} className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Replies go to (optional)</span>
                <input name="replyTo" type="email" defaultValue={s?.replyTo ?? ""} className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Office inbox (optional)</span>
                <input name="officeEmail" type="email" defaultValue={s?.officeEmail ?? ""} className="p-input" />
                <span className="mt-1 block text-xs text-muted">Gets a copy of each new application and website message.</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm font-medium text-navy-900 sm:col-span-2">
                <input type="checkbox" name="enabled" defaultChecked={s?.enabled ?? true} className="size-4 accent-navy-900" /> Send emails
              </label>
              <div className="sm:col-span-2">
                <Submit>{s ? "Save and re-check the login" : "Connect mail account"}</Submit>
              </div>
            </ActionForm>

            {s && (
              <div className="grid gap-4 border-t border-line pt-5">
                <ActionForm action={sendTestEmail} className="flex flex-wrap items-end gap-2">
                  <label className="block min-w-56 flex-1">
                    <span className="p-label">Send a test email to</span>
                    <input name="to" type="email" defaultValue={user.email} className="p-input" />
                  </label>
                  <Submit className="p-btn-ghost">
                    <Mail className="size-4" /> Send test
                  </Submit>
                </ActionForm>
                <form action={disconnectEmail}>
                  <Submit className="text-sm font-semibold text-red-600 hover:underline" confirm="Disconnect the mail account? Its saved password is deleted and no emails are sent until you connect again.">
                    Disconnect and delete the saved password
                  </Submit>
                </form>
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card title="What gets sent">
            <ul className="divide-y divide-line text-sm">
              {[
                ["Application received", "To the applicant, with a copy to the office inbox"],
                ["Invoice issued", "To the student and linked parent, with the pay link"],
                ["Payment receipt", "When a payment is recorded or made online"],
                ["Homework set and reviewed", "To the students of the subject and their parents"],
                ["Password reset", "When someone uses “Forgot password” on the sign-in page"],
              ].map(([a, b]) => (
                <li key={a} className="px-5 py-3 sm:px-6">
                  <span className="font-semibold text-navy-900">{a}</span>
                  <span className="block text-muted">{b}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Card title="Recent emails" className="mt-6">
        {log.length ? (
          <TableWrap>
            <table className="p-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>To</th>
                  <th>Type</th>
                  <th>Subject</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {log.map((l) => (
                  <tr key={l.id}>
                    <td className="whitespace-nowrap">{when(l.createdAt)}</td>
                    <td className="break-all">{l.to}</td>
                    <td className="whitespace-nowrap">{kinds[l.kind] ?? l.kind}</td>
                    <td>{l.subject}</td>
                    <td>
                      <Badge value={l.status === "sent" ? "PAID" : l.status === "failed" ? "UNPAID" : "INACTIVE"} label={l.status === "sent" ? "Sent" : l.status === "failed" ? "Failed" : "Not sent"} />
                      {l.error && <span className="mt-1 block max-w-64 text-xs text-muted">{l.error}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        ) : (
          <Empty title="No emails yet" hint="Every email the system sends, or would have sent, is listed here." />
        )}
      </Card>
    </>
  );
}
