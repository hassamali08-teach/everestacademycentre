"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/portal/form";
import { audit, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { later, mailSettings, sendMail, siteUrl } from "@/lib/mail";
import { workContext } from "@/lib/school";
import { INVITE_DAYS, createStudentLogins, inviteToken, loginsWithoutPassword } from "@/lib/student-logins";

export async function createLogins(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  const result = await createStudentLogins(schoolId, f.get("includeInactive") === "on");
  await audit(user, "bulk-create-logins", "School", schoolId, `${result.created} created, ${result.linked} linked, ${result.skipped} skipped`);
  revalidatePath("/portal", "layout");
  if (!result.created && !result.linked) return { ok: true, message: result.skipped ? `Nothing to create. ${result.skipped} email address${result.skipped === 1 ? " needs" : "es need"} your attention below.` : "Every student with an email address already has a login." };
  return { ok: true, message: `${result.created} login${result.created === 1 ? "" : "s"} created${result.linked ? `, ${result.linked} existing account${result.linked === 1 ? "" : "s"} linked` : ""}${result.skipped ? `, ${result.skipped} skipped (listed below)` : ""}. Next, send the invitations so students can choose a password.` };
}

/** Emails every student account that has no password yet a link to choose one. */
export async function sendInvitations(_: FormState, __: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  if (!(await mailSettings(schoolId))) return { message: "Connect the school's mail account under Email settings first. Invitations are sent from it." };
  const school = await db.school.findUniqueOrThrow({ where: { id: schoolId } });
  const waiting = await loginsWithoutPassword(schoolId);
  if (!waiting.length) return { ok: true, message: "Every student login already has a password. Nobody is waiting for an invitation." };
  later(async () => {
    for (const account of waiting) {
      const token = await inviteToken(account.id);
      await sendMail({
        schoolId,
        to: account.email,
        kind: "account-invite",
        subject: `Your ${school.name} student portal account`,
        message: {
          heading: `Welcome to the student portal, ${account.name.trim().split(/\s+/)[0]}`,
          lines: [`${school.name} has created your student portal account. In the portal you can see your courses, homework, timetable, results and invoices.`, `Your sign-in email is ${account.email}. Choose your password with the button below.`],
          button: { label: "Choose my password", url: `${siteUrl()}/reset/${token}` },
          footnote: `This link works once and expires in ${INVITE_DAYS} days. After that, use “Forgot your password?” on the sign-in page to get a new one.`,
        },
      });
    }
  });
  await audit(user, "send-invitations", "School", schoolId, String(waiting.length));
  revalidatePath("/portal/student-logins");
  return { ok: true, message: `Sending ${waiting.length} invitation${waiting.length === 1 ? "" : "s"} now. This takes a few minutes; the result of each one appears under Email settings.` };
}
