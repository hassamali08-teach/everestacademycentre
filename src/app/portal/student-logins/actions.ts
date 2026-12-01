"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/portal/form";
import { audit, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { later, mailSettings, sendMail, siteUrl } from "@/lib/mail";
import { workContext } from "@/lib/school";
import { INVITE_DAYS, createParentLogins, createStudentLogins, importParentEmails, inviteToken, loginsWithoutPassword } from "@/lib/student-logins";

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function summary(kind: "student" | "parent", r: { created: number; linked: number; skipped: number }): FormState {
  if (!r.created && !r.linked) return { ok: true, message: r.skipped ? `Nothing to create. ${r.skipped} email address${r.skipped === 1 ? " needs" : "es need"} your attention below.` : kind === "student" ? "Every student with an email address already has a login." : "Every parent email on file already has a login. Add more parent emails first." };
  return { ok: true, message: `${count(r.created, `${kind} login`)} created${r.linked ? `, ${count(r.linked, "existing account")} linked` : ""}${r.skipped ? `, ${r.skipped} skipped (listed below)` : ""}. Next, send the invitations so they can choose a password.` };
}

export async function createLogins(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  const result = await createStudentLogins(schoolId, f.get("includeInactive") === "on");
  await audit(user, "bulk-create-logins", "School", schoolId, `students: ${result.created} created, ${result.linked} linked, ${result.skipped} skipped`);
  revalidatePath("/portal", "layout");
  return summary("student", result);
}

export async function createParents(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  const result = await createParentLogins(schoolId, f.get("includeInactive") === "on");
  await audit(user, "bulk-create-logins", "School", schoolId, `parents: ${result.created} created, ${result.linked} linked, ${result.skipped} skipped`);
  revalidatePath("/portal", "layout");
  return summary("parent", result);
}

/** Parent emails from a pasted list or an uploaded .csv file. */
export async function importParents(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  const file = f.get("file");
  let raw = String(f.get("list") ?? "");
  if (file instanceof File && file.size > 0) {
    if (file.size > 1024 * 1024) return { message: "That file is too large. The limit is 1 MB." };
    if (!/\.(csv|txt)$/i.test(file.name)) return { message: "Upload a .csv file. In Excel or Google Sheets, use Save as or Download, then choose CSV. Or copy the two columns and paste them in the box." };
    raw = await file.text();
  }
  if (!raw.trim()) return { message: "Paste the list or choose a .csv file." };
  const r = await importParentEmails(schoolId, raw);
  await audit(user, "import-parent-emails", "School", schoolId, `${r.people} matched, ${r.problems.length} problems`);
  revalidatePath("/portal/student-logins");
  const shown = r.problems.slice(0, 8).join(". ");
  if (!r.people) return { message: `No parent emails were saved. ${shown}${r.problems.length > 8 ? ` … and ${r.problems.length - 8} more.` : ""}` };
  return { ok: true, message: `Parent email saved for ${count(r.people, "student")}.${r.problems.length ? ` ${count(r.problems.length, "line")} skipped: ${shown}${r.problems.length > 8 ? " …" : ""}` : ""} Now create the parent logins.` };
}

/** Emails every student and parent account that has no password yet a link to choose one. */
export async function sendInvitations(_: FormState, __: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  if (!(await mailSettings(schoolId))) return { message: "Connect the school's mail account under Email settings first. Invitations are sent from it." };
  const school = await db.school.findUniqueOrThrow({ where: { id: schoolId } });
  const waiting = await loginsWithoutPassword(schoolId);
  if (!waiting.length) return { ok: true, message: "Every login already has a password. Nobody is waiting for an invitation." };
  later(async () => {
    for (const account of waiting) {
      const token = await inviteToken(account.id);
      const parent = account.role === "PARENT";
      const children = [...new Set(account.children.map((c) => c.name))].join(" and ");
      await sendMail({
        schoolId,
        to: account.email,
        kind: "account-invite",
        subject: `Your ${school.name} ${parent ? "parent" : "student"} portal account`,
        message: {
          heading: parent ? "Welcome to the parent portal" : `Welcome to the student portal, ${account.name.trim().split(/\s+/)[0]}`,
          lines: [
            parent
              ? `${school.name} has created a parent portal account for you${children ? `, linked to ${children}` : ""}. In the portal you can follow courses, homework, attendance, results and invoices.`
              : `${school.name} has created your student portal account. In the portal you can see your courses, homework, timetable, results and invoices.`,
            `Your sign-in email is ${account.email}. Choose your password with the button below.`,
          ],
          button: { label: "Choose my password", url: `${siteUrl()}/reset/${token}` },
          footnote: `This link works once and expires in ${INVITE_DAYS} days. After that, use “Forgot your password?” on the sign-in page to get a new one.`,
        },
      });
    }
  });
  await audit(user, "send-invitations", "School", schoolId, String(waiting.length));
  revalidatePath("/portal/student-logins");
  return { ok: true, message: `Sending ${count(waiting.length, "invitation")} now. This takes a few minutes; the result of each one appears under Email settings.` };
}
