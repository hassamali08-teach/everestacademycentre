"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { audit, endSession, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { hashPassword, verifyLegacyPassword, verifyPassword } from "@/lib/passwords";
import type { FormState } from "@/components/portal/form";

// Simple in-memory throttle: 6 attempts per email+IP every 10 minutes.
const attempts = new Map<string, { n: number; until: number }>();
const WINDOW = 10 * 60 * 1000;

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { message: "Enter your email and password." };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const key = `${email}|${ip}`;
  const now = Date.now();
  const entry = attempts.get(key);
  if (entry && entry.until > now && entry.n >= 6) return { message: "Too many attempts. Please wait 10 minutes and try again." };

  const user = await db.user.findUnique({ where: { email } });
  let ok = false;
  if (user?.isActive) {
    if (user.passwordHash) ok = await verifyPassword(password, user.passwordHash);
    else if (user.legacyHash) {
      ok = await verifyLegacyPassword(password, user.legacyHash);
      // First successful sign-in with the old WordPress password: store a modern hash and drop the old one.
      if (ok) await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password), legacyHash: null } });
    }
  }

  if (!ok || !user) {
    attempts.set(key, { n: entry && entry.until > now ? entry.n + 1 : 1, until: now + WINDOW });
    return { message: "That email and password do not match an active account." };
  }

  attempts.delete(key);
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await startSession(user.id);
  await audit(null, "login", "User", user.id);
  redirect("/portal");
}

export async function logout() {
  await endSession();
  redirect("/login");
}
