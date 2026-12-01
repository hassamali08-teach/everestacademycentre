import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { sealData, unsealData } from "iron-session";
import type { UserRole } from "@prisma/client";
import { db } from "./db";

const COOKIE = "everest_session";
const MAX_AGE = 60 * 60 * 12; // 12 hours
const password = () => {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET is missing or too short");
  return secret;
};

type SessionData = { userId: string };

export async function startSession(userId: string) {
  const sealed = await sealData({ userId } satisfies SessionData, { password: password(), ttl: MAX_AGE });
  (await cookies()).set(COOKIE, sealed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export const STAFF_ROLES: UserRole[] = ["SUPER_ADMIN", "ADMIN", "STAFF", "TEACHER", "ACCOUNTANT"];

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  /** School this person works at. Null for super admins (all schools), students and parents. */
  schoolId: number | null;
  staffId: number | null;
  roleName: string | null;
  permissions: string[];
};

/** Reads the signed-in user once per request. Returns null when nobody is signed in. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const sealed = (await cookies()).get(COOKIE)?.value;
  if (!sealed) return null;
  // Checking the session reads the clock (expiry), so it must run per request, never in a prerender.
  await connection();
  let data: Partial<SessionData>;
  try {
    data = await unsealData<SessionData>(sealed, { password: password(), ttl: MAX_AGE });
  } catch {
    return null;
  }
  if (!data.userId) return null;
  const user = await db.user.findUnique({
    where: { id: data.userId },
    include: { staff: { where: { isActive: true }, include: { staffRole: true }, take: 1 } },
  });
  if (!user || !user.isActive) return null;
  const staff = user.staff[0];
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    schoolId: staff?.schoolId ?? null,
    staffId: staff?.id ?? null,
    roleName: staff?.staffRole?.name ?? null,
    permissions: staff?.staffRole?.permissions ?? [],
  };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export const isStaff = (u: CurrentUser) => STAFF_ROLES.includes(u.role);
export const isAdmin = (u: CurrentUser) => u.role === "SUPER_ADMIN" || u.role === "ADMIN";

/**
 * Permission check. Admins can do everything in their school. Staff and teachers get
 * the permission list of their role (same names as the old system, e.g. "view_students").
 */
export function can(u: CurrentUser, permission: string) {
  if (isAdmin(u)) return true;
  if (u.role === "ACCOUNTANT") return /invoices|fees|payments|expenses|income|view_students/.test(permission);
  if (u.role === "STAFF" || u.role === "TEACHER") return u.permissions.includes(permission);
  return false;
}

export async function requireStaff(permission?: string) {
  const user = await requireUser();
  if (!isStaff(user)) redirect("/portal");
  if (permission && !can(user, permission)) redirect("/portal?denied=1");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdmin(user)) redirect("/portal?denied=1");
  return user;
}

const SCHOOL_COOKIE = "everest_school";

/** The school the user is working in. Super admins can switch; everyone else is fixed. */
export async function activeSchoolId(user: CurrentUser) {
  if (user.schoolId) return user.schoolId;
  const picked = Number((await cookies()).get(SCHOOL_COOKIE)?.value);
  if (picked && (await db.school.count({ where: { id: picked } }))) return picked;
  const first = await db.school.findFirst({ orderBy: { id: "asc" }, select: { id: true } });
  return first?.id ?? 1;
}

export async function setActiveSchool(id: number) {
  (await cookies()).set(SCHOOL_COOKIE, String(id), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
}

export async function audit(user: CurrentUser | null, action: string, entity: string, entityId?: string | number, detail?: string) {
  await db.auditLog.create({ data: { userId: user?.id, action, entity, entityId: entityId == null ? null : String(entityId), detail } });
}
