"use server";

import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/portal/form";
import { db } from "@/lib/db";
import { sendMail, siteUrl } from "@/lib/mail";
import { schoolForUser } from "@/lib/notify";
import { hashPassword } from "@/lib/passwords";

const HOUR = 60 * 60 * 1000;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const attempts = new Map<string, { n: number; until: number }>();

/** The answer is the same whether or not the address has an account, so the form cannot be used to find out who has one. */
const SAME_ANSWER: FormState = { ok: true, message: "If that address has an account, we have sent a link to reset the password. It works for one hour. Check the spam folder too." };

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { message: "Enter the email address of your account." };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  for (const key of [`e|${email}`, `i|${ip}`]) {
    const now = Date.now();
    const e = attempts.get(key);
    if (e && e.until > now && e.n >= (key.startsWith("e|") ? 3 : 10)) return SAME_ANSWER;
    attempts.set(key, { n: e && e.until > now ? e.n + 1 : 1, until: e && e.until > now ? e.until : now + HOUR });
  }

  const user = await db.user.findUnique({ where: { email } });
  if (!user?.isActive) return SAME_ANSWER;

  const token = randomBytes(32).toString("base64url");
  await db.passwordReset.deleteMany({ where: { userId: user.id } }); // only the newest link works
  await db.passwordReset.create({ data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + HOUR) } });
  await sendMail({
    schoolId: await schoolForUser(user.id),
    to: user.email,
    kind: "password-reset",
    subject: "Reset your school portal password",
    message: { heading: "Reset your password", lines: [`Hello ${user.name.split(" ")[0]}, we received a request to reset the password for your school portal account.`], button: { label: "Choose a new password", url: `${siteUrl()}/reset/${token}` }, footnote: "This link works once and expires in one hour. If you did not ask for it, you can ignore this email; your password stays the same." },
  });
  return SAME_ANSWER;
}

export async function validResetToken(token: string) {
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token)) return null;
  const row = await db.passwordReset.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
  if (!row || row.usedAt || row.expiresAt < new Date() || !row.user.isActive) return null;
  return row;
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  const again = String(form.get("again") ?? "");
  const row = await validResetToken(token);
  if (!row) return { message: "This reset link has expired or was already used. Ask for a new one." };
  if (password.length < 8) return { message: "Choose a password of at least 8 characters." };
  if (password !== again) return { message: "The two passwords do not match." };

  await db.$transaction([
    db.user.update({ where: { id: row.userId }, data: { passwordHash: await hashPassword(password), legacyHash: null } }),
    db.passwordReset.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    db.auditLog.create({ data: { userId: row.userId, action: "reset-password-by-email", entity: "User", entityId: row.userId } }),
  ]);
  redirect("/login?reset=1");
}
