import type { Prisma, StudentStatus } from "@prisma/client";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { Badge, Card, Empty, PageTitle, TableWrap, fmtDate } from "@/components/portal/kit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";

export const metadata = { title: "Students" };
const PAGE = 25;
const STATUSES: StudentStatus[] = ["ACTIVE", "PENDING", "INACTIVE", "GRADUATED", "TRANSFERRED"];

export default async function Students({ searchParams }: PageProps<"/portal/students">) {
  const user = await requireStaff("view_students");
  const { schoolId, session, sessionId } = await workContext(user);
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = STATUSES.includes(sp.status as StudentStatus) ? (sp.status as StudentStatus) : undefined;
  const classId = Number(sp.class) || undefined;
  const all = sp.scope === "all";
  const page = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.StudentWhereInput = {
    schoolId,
    ...(all ? {} : { sessionId }),
    ...(status ? { status } : {}),
    ...(classId ? { section: { classId } } : {}),
    ...(q
      ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { enrollmentNumber: { contains: q } }, { admissionNumber: { contains: q } }, { phone: { contains: q } }] }
      : {}),
  };
  const [total, rows, classes] = await Promise.all([
    db.student.count({ where }),
    db.student.findMany({ where, orderBy: [{ createdAt: "desc" }], skip: (page - 1) * PAGE, take: PAGE, include: { section: { include: { schoolClass: true } }, session: true, _count: { select: { subjects: true } } } }),
    db.schoolClass.findMany({ where: { schoolId }, orderBy: [{ sort: "asc" }, { label: "asc" }] }),
  ]);
  const pages = Math.ceil(total / PAGE);
  const link = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (status) u.set("status", status);
    if (classId) u.set("class", String(classId));
    if (all) u.set("scope", "all");
    if (p > 1) u.set("page", String(p));
    return `/portal/students?${u}`;
  };

  return (
    <>
      <PageTitle title="Students" sub={`${total} record${total === 1 ? "" : "s"} · ${all ? "all sessions" : (session?.label ?? "")}`}>
        {can(user, "manage_admissions") && (
          <Link href="/portal/students/new" className="p-btn-primary">
            <Plus className="size-4" /> Admit student
          </Link>
        )}
      </PageTitle>

      <Card>
        <form className="grid gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_auto]">
          <label className="relative block">
            <span className="sr-only">Search</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input name="q" defaultValue={q} placeholder="Name, email, phone or number" className="p-input !pl-10" />
          </label>
          <select name="status" defaultValue={status ?? ""} aria-label="Status" className="p-input">
            <option value="">Any status</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s[0] + s.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
          <select name="class" defaultValue={classId ?? ""} aria-label="Class" className="p-input">
            <option value="">Any class</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <select name="scope" defaultValue={all ? "all" : ""} aria-label="Sessions" className="p-input">
            <option value="">{session?.label ?? "This session"}</option>
            <option value="all">All sessions</option>
          </select>
          <button className="p-btn-primary">Filter</button>
        </form>

        {rows.length ? (
          <TableWrap>
            <table className="p-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Enrollment no.</th>
                  <th>Class</th>
                  <th>Session</th>
                  <th>Courses</th>
                  <th>Admitted</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/portal/students/${s.id}`} className="font-semibold text-navy-900 hover:underline">
                        {s.name}
                      </Link>
                      <span className="block text-xs text-muted">{s.email ?? s.phone ?? "No contact"}</span>
                    </td>
                    <td className="font-mono text-xs">{s.enrollmentNumber ?? "—"}</td>
                    <td className="whitespace-nowrap">{s.section ? `${s.section.schoolClass.label} · ${s.section.label}` : "—"}</td>
                    <td className="whitespace-nowrap">{s.session.label}</td>
                    <td>{s._count.subjects}</td>
                    <td className="whitespace-nowrap">{fmtDate(s.admissionDate)}</td>
                    <td>
                      <Badge value={s.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        ) : (
          <Empty title="No students match" hint="Try another search, clear the filters, or look in all sessions." />
        )}

        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm">
            <span className="text-muted">
              Page {page} of {pages}
            </span>
            <span className="flex gap-2">
              {page > 1 && (
                <Link href={link(page - 1)} className="p-btn-ghost !py-1.5">
                  Previous
                </Link>
              )}
              {page < pages && (
                <Link href={link(page + 1)} className="p-btn-ghost !py-1.5">
                  Next
                </Link>
              )}
            </span>
          </div>
        )}
      </Card>
    </>
  );
}
