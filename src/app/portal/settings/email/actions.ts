"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/portal/form";
import { audit, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendMail, transport } from "@/lib/mail";
import { workContext } from "@/lib/school";
import { decrypt, encrypt, hint } from "@/lib/secrets";

const field = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const fail = (message: string): FormState => ({ ok: false, message });

/** Saves the mail account after checking that the mail server accepts the login. An empty password keeps the saved one. */
export async function saveEmail(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  const current = await db.emailSetting.findUnique({ where: { schoolId } });
  const host = field(f, "host").toLowerCase();
  const port = Number(field(f, "port")) || 587;
  const secure = port === 465; // 465 is encrypted from the first byte; 587 and 25 upgrade with STARTTLS
  const username = field(f, "username") || null;
  const newPassword = String(f.get("password") ?? "");
  const fromEmail = field(f, "fromEmail").toLowerCase();
  const replyTo = field(f, "replyTo").toLowerCase() || null;
  const officeEmail = field(f, "officeEmail").toLowerCase() || null;
  const enabled = f.get("enabled") === "on";

  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) return fail("Enter the mail server address, for example smtp.gmail.com.");
  if (![25, 465, 587, 2525].includes(port)) return fail("The port is usually 587 (or 465).");
  if (!isEmail(fromEmail)) return fail("Enter the address emails are sent from.");
  if ((replyTo && !isEmail(replyTo)) || (officeEmail && !isEmail(officeEmail))) return fail("Check the reply-to and office addresses.");
  const password = newPassword || decrypt(current?.passwordEnc);
  if (username && !password) return fail(current?.passwordEnc ? "The saved password can no longer be read. Enter it again." : "Enter the password for this mail account.");

  try {
    await transport({ host, port, secure, username, password }).verify();
  } catch (e) {
    return fail(`The mail server did not accept these settings: ${(e instanceof Error ? e.message : "no response").slice(0, 200)}`);
  }

  const data = { enabled, host, port, secure, username, fromName: field(f, "fromName") || null, fromEmail, replyTo, officeEmail, ...(newPassword ? { passwordEnc: encrypt(newPassword), passwordHint: hint(newPassword) } : {}) };
  await db.emailSetting.upsert({ where: { schoolId }, create: { schoolId, ...data }, update: data });
  await audit(user, "email-settings", "School", schoolId, `${host}:${port} ${enabled ? "on" : "off"}${newPassword ? " password changed" : ""}`);
  revalidatePath("/portal/settings/email");
  return { ok: true, message: `The mail server accepted the login. Email is ${enabled ? "switched on" : "saved but switched off"}. Send yourself a test below to confirm delivery.` };
}

export async function sendTestEmail(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  const to = field(f, "to").toLowerCase() || user.email;
  if (!isEmail(to)) return fail("Enter a valid address to send the test to.");
  const status = await sendMail({ schoolId, to, kind: "test", subject: "Test email from your school portal", message: { heading: "Email is working", lines: ["This is a test message from the school portal. If you can read it, notifications and password reset emails will be delivered."], footnote: `Requested by ${user.name}.` } });
  revalidatePath("/portal/settings/email");
  if (status === "sent") return { ok: true, message: `Test email sent to ${to}. Check the inbox, and the spam folder if it is not there.` };
  if (status === "skipped") return fail("Email is not switched on yet. Save the settings with “Send emails” ticked first.");
  const last = await db.emailLog.findFirst({ where: { schoolId, kind: "test" }, orderBy: { id: "desc" } });
  return fail(`The test could not be sent: ${last?.error ?? "unknown error"}`);
}

export async function disconnectEmail() {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  await db.emailSetting.deleteMany({ where: { schoolId } });
  await audit(user, "email-settings", "School", schoolId, "disconnected");
  revalidatePath("/portal/settings/email");
}
