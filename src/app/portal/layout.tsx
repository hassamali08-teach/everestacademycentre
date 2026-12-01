import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal/shell";
import { requireUser, isStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { navFor, roleLabel } from "@/lib/nav";
import { myStudents, workContext } from "@/lib/school";
import { logout } from "../login/actions";
import { switchSchool, switchTerm } from "./actions";

export const metadata: Metadata = { title: { default: "School portal", template: "%s | School portal" }, robots: { index: false, follow: false } };

async function Shell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  let schoolName = "Everest Academy Centre";
  let switcher: React.ReactNode = null;

  if (isStaff(user)) {
    const ctx = await workContext(user);
    const schools = await db.school.findMany({ orderBy: { id: "asc" }, select: { id: true, name: true } });
    schoolName = schools.find((s) => s.id === ctx.schoolId)?.name ?? schoolName;
    switcher = (
      <div className="flex items-center gap-2">
        {user.role === "SUPER_ADMIN" && schools.length > 1 && (
          <form action={switchSchool} className="flex shrink-0 items-center">
            <select name="schoolId" defaultValue={ctx.schoolId} aria-label="School" className="p-input !w-auto !py-2 text-xs">
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button className="p-btn-ghost ml-1 !px-3 !py-2 text-xs">Switch</button>
          </form>
        )}
        <form action={switchTerm} className="flex shrink-0 items-center">
          <select name="sessionId" defaultValue={ctx.sessionId} aria-label="Academic session" className="p-input !w-auto !py-2 text-xs">
            {ctx.sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
                {s.isCurrent ? " (current)" : ""}
              </option>
            ))}
          </select>
          <button className="p-btn-ghost ml-1 !px-3 !py-2 text-xs">Go</button>
        </form>
      </div>
    );
  } else {
    const mine = await myStudents(user);
    schoolName = mine[0]?.school.name ?? schoolName;
  }

  return (
    <PortalShell nav={navFor(user)} user={{ name: user.name, email: user.email, roleLabel: user.roleName ?? roleLabel[user.role] }} schoolName={schoolName} switcher={switcher} logout={logout}>
      {children}
    </PortalShell>
  );
}

function Loading() {
  return (
    <div className="grid min-h-dvh place-items-center bg-sand">
      <div className="size-10 animate-spin rounded-full border-4 border-sky-100 border-t-navy-900" aria-label="Loading" />
    </div>
  );
}

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
