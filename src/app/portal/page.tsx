import Link from "next/link";
import { ArrowRight, CalendarClock, ClipboardCheck, GraduationCap, Inbox, Library, Plus, Receipt, Users, Wallet } from "lucide-react";
import { Badge, Card, Empty, Stat, TableWrap, fmtDate, fmtMoney } from "@/components/portal/kit";
import { can, isStaff, requireUser, type CurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { DAYS } from "@/lib/days";
import { myStudents, workContext } from "@/lib/school";

export default async function PortalHome({ searchParams }: PageProps<"/portal">) {
  const user = await requireUser();
  const { denied } = await searchParams;
  return (
    <>
      {denied && <p className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Your role does not have access to that page.</p>}
      {isStaff(user) ? <StaffHome user={user} /> : <FamilyHome user={user} />}
    </>
  );
}

/** Navy welcome panel at the top of every dashboard. */
function Welcome({ first, line, sub, children, aside }: { first: string; line: string; sub: string; children?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="on-dark relative mb-6 overflow-hidden rounded-[2rem] bg-navy-900 text-white">
      <div className="absolute -right-24 -top-24 size-[26rem] rounded-full bg-navy-700/70 blur-[90px]" aria-hidden />
      <div className="grain absolute inset-0 opacity-60" aria-hidden />
      <div className="relative grid gap-8 p-7 sm:p-10 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
        <div>
          <p className="eyebrow !text-gold-400">{sub}</p>
          <h1 className="mt-3 text-[2.2rem] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-5xl">
            {line} <span className="accent">{first}.</span>
          </h1>
          {children && <div className="mt-7 flex flex-wrap gap-2.5">{children}</div>}
        </div>
        {aside && <div className="space-y-2.5">{aside}</div>}
      </div>
    </section>
  );
}

function Signal({ href, label, value, alert }: { href: string; label: string; value: React.ReactNode; alert?: boolean }) {
  return (
    <Link href={href} className="group flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3 backdrop-blur transition hover:border-gold-400/50">
      <span className="flex items-center gap-2.5 text-sm text-white/80">
        <span className={`size-2 rounded-full ${alert ? "animate-pulse bg-gold-400" : "bg-emerald-400"}`} /> {label}
      </span>
      <span className="flex items-center gap-2 font-semibold">
        {value} <ArrowRight className="size-4 text-white/50 transition group-hover:translate-x-0.5 group-hover:text-white" />
      </span>
    </Link>
  );
}

async function StaffHome({ user }: { user: CurrentUser }) {
  const { schoolId, session, sessionId } = await workContext(user);
  const inSession = { schoolId, sessionId };
  const [active, pending, staff, subjects, unpaid, paid, inquiries, recent, notices, mySubjects] = await Promise.all([
    db.student.count({ where: { ...inSession, status: "ACTIVE" } }),
    db.student.count({ where: { schoolId, status: "PENDING" } }),
    db.staff.count({ where: { schoolId, isActive: true } }),
    db.subject.count({ where: { schoolClass: { schoolId } } }),
    db.invoice.findMany({ where: { student: { schoolId }, status: { in: ["UNPAID", "PARTIAL"] } }, select: { amount: true, discount: true, payments: { select: { amount: true } } } }),
    db.payment.aggregate({ where: { student: { schoolId } }, _sum: { amount: true } }),
    db.inquiry.count({ where: { schoolId, status: "NEW" } }),
    db.student.findMany({ where: inSession, orderBy: { createdAt: "desc" }, take: 6, include: { section: { include: { schoolClass: true } } } }),
    db.notice.findMany({ where: { schoolId, isActive: true }, orderBy: { createdAt: "desc" }, take: 4 }),
    user.staffId ? db.teacherSubject.findMany({ where: { staffId: user.staffId }, include: { subject: { include: { schoolClass: true, _count: { select: { students: true } } } } } }) : [],
  ]);
  // What is still owed: invoiced amount less discounts and payments already received.
  const outstanding = unpaid.reduce((t, i) => t + Number(i.amount) - Number(i.discount) - i.payments.reduce((p, x) => p + Number(x.amount), 0), 0);

  return (
    <>
      <Welcome
        first={user.name.split(" ")[0]}
        line="Welcome back,"
        sub={`${session?.label ?? "No session"} · figures are for this session unless noted`}
        aside={
          <>
            {can(user, "manage_admissions") && <Signal href="/portal/admissions" label="Applications waiting" value={pending} alert={pending > 0} />}
            {can(user, "view_inquiries") && <Signal href="/portal/inquiries" label="New inquiries" value={inquiries} alert={inquiries > 0} />}
            {can(user, "view_invoices") && <Signal href="/portal/invoices?status=UNPAID" label="Open invoices" value={unpaid.length} alert={unpaid.length > 0} />}
          </>
        }
      >
        {can(user, "manage_admissions") && (
          <Link href="/portal/students/new" className="p-btn bg-white text-navy-900 hover:shadow-lift">
            <Plus className="size-4" /> Admit student
          </Link>
        )}
        {can(user, "add_invoices") && (
          <Link href="/portal/invoices/new" className="p-btn border border-white/25 text-white hover:bg-white/10">
            <Receipt className="size-4" /> New invoice
          </Link>
        )}
        {can(user, "view_attendance") && (
          <Link href="/portal/attendance" className="p-btn border border-white/25 text-white hover:bg-white/10">
            Take attendance
          </Link>
        )}
      </Welcome>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {can(user, "view_students") && <Stat icon={GraduationCap} label="Active students" value={active} hint={session?.label} href="/portal/students" />}
        {can(user, "view_invoices") && <Stat icon={Receipt} label="Outstanding" value={fmtMoney(outstanding)} hint="All sessions" href="/portal/invoices" tone="red" />}
        {can(user, "view_invoices") && <Stat icon={Wallet} label="Payments received" value={fmtMoney(paid._sum.amount ?? 0)} hint="All sessions" tone="green" />}
        {can(user, "view_subjects") && <Stat icon={Library} label="Subjects" value={subjects} href="/portal/classes" tone="sky" />}
        {can(user, "manage_admissions") && <Stat icon={ClipboardCheck} label="Applications waiting" value={pending} hint="Submitted on the website" href="/portal/admissions" tone="gold" />}
        {can(user, "view_inquiries") && <Stat icon={Inbox} label="New inquiries" value={inquiries} href="/portal/inquiries" tone="gold" />}
        {can(user, "manage_employees") && <Stat icon={Users} label="Active staff" value={staff} href="/portal/staff" tone="sky" />}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        {can(user, "view_students") && (
          <Card
            title="Latest admissions"
            action={
              <Link href="/portal/students" className="group inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900">
                All students <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
              </Link>
            }
          >
            {recent.length ? (
              <TableWrap>
                <table className="p-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Class</th>
                      <th>Admitted</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <Link href={`/portal/students/${s.id}`} className="flex items-center gap-3">
                            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sky-100 text-xs font-semibold text-navy-900">{s.name.slice(0, 2).toUpperCase()}</span>
                            <span>
                              <span className="block font-semibold text-navy-900 hover:underline">{s.name}</span>
                              <span className="block text-xs text-muted">{s.enrollmentNumber ?? "No number yet"}</span>
                            </span>
                          </Link>
                        </td>
                        <td>{s.section ? `${s.section.schoolClass.label} · ${s.section.label}` : "—"}</td>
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
              <Empty title="No students in this session yet" hint="Switch session in the top bar, or admit a student." />
            )}
          </Card>
        )}

        <div className="space-y-6">
          {mySubjects.length > 0 && (
            <Card title="Subjects you teach">
              <ul className="divide-y divide-line">
                {mySubjects.map(({ subject }) => (
                  <li key={subject.id} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm sm:px-6">
                    <span className="flex items-center gap-3">
                      <span className="rounded-full bg-navy-900 px-2.5 py-1 text-[0.7rem] font-bold tracking-wide text-white">{subject.code ?? "—"}</span>
                      <span>
                        <span className="block font-medium text-navy-900">{subject.label}</span>
                        <span className="block text-xs text-muted">{subject.schoolClass.label}</span>
                      </span>
                    </span>
                    <span className="whitespace-nowrap text-xs text-muted">{subject._count.students} students</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Notices notices={notices} />
        </div>
      </div>
    </>
  );
}

function Notices({ notices }: { notices: { id: number; title: string; body: string; createdAt: Date }[] }) {
  return (
    <Card title="Notices">
      {notices.length ? (
        <ul className="divide-y divide-line">
          {notices.map((n) => (
            <li key={n.id} className="px-5 py-4 sm:px-6">
              <p className="text-sm font-semibold text-navy-900">{n.title}</p>
              <p className="mt-0.5 line-clamp-2 text-sm text-muted">{n.body}</p>
              <p className="mt-1.5 text-xs text-muted">{fmtDate(n.createdAt)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No notices yet" />
      )}
    </Card>
  );
}

async function FamilyHome({ user }: { user: CurrentUser }) {
  const records = await myStudents(user);
  const first = user.name.split(" ")[0];
  if (!records.length) {
    return (
      <>
        <Welcome first={first} line="Welcome," sub="Your account is ready" />
        <Card>
          <Empty title="No student record is linked to your account yet" hint="Please contact the school office so they can connect your account to the student record." />
        </Card>
      </>
    );
  }
  const ids = records.map((r) => r.id);
  const latest = records[0];
  const [subjects, open, routines, notices] = await Promise.all([
    db.studentSubject.findMany({ where: { studentId: latest.id }, include: { subject: true }, orderBy: { subject: { code: "asc" } } }),
    db.invoice.findMany({ where: { studentId: { in: ids }, status: { in: ["UNPAID", "PARTIAL"] } }, include: { payments: true } }),
    latest.sectionId ? db.routine.findMany({ where: { sectionId: latest.sectionId }, include: { subject: true }, orderBy: [{ day: "asc" }, { startTime: "asc" }], take: 6 }) : [],
    db.notice.findMany({ where: { schoolId: latest.schoolId, isActive: true, audience: { in: ["all", user.role === "PARENT" ? "parents" : "students"] } }, orderBy: { createdAt: "desc" }, take: 4 }),
  ]);
  const due = open.reduce((t, i) => t + Number(i.amount) - Number(i.discount) - i.payments.reduce((p, x) => p + Number(x.amount), 0), 0);
  const children = [...new Map(records.map((r) => [r.name, r])).values()];
  const place = latest.section ? `${latest.section.schoolClass.label} · ${latest.section.label}` : "No class yet";

  return (
    <>
      <Welcome
        first={first}
        line="Welcome,"
        sub={user.role === "PARENT" ? `Here is how ${children.map((c) => c.name.split(" ")[0]).join(" and ")} is doing` : `${latest.session.label} · ${place}`}
        aside={
          <>
            <Signal href="/portal/my/invoices" label="Amount due" value={fmtMoney(due)} alert={due > 0} />
            <Signal href="/portal/my/courses" label="Courses this session" value={subjects.length} />
          </>
        }
      >
        <Link href="/portal/my/courses" className="p-btn bg-white text-navy-900 hover:shadow-lift">
          {user.role === "PARENT" ? "See courses" : "Go to my courses"} <ArrowRight className="size-4" />
        </Link>
        {due > 0 && (
          <Link href="/portal/my/invoices" className="p-btn border border-white/25 text-white hover:bg-white/10">
            <Receipt className="size-4" /> View invoices
          </Link>
        )}
      </Welcome>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {user.role === "PARENT" && <Stat icon={Users} label="Children" value={children.length} hint={children.map((c) => c.name).join(", ")} />}
        <Stat icon={Library} label="Courses this session" value={subjects.length} href="/portal/my/courses" tone="sky" />
        <Stat icon={Receipt} label="Amount due" value={fmtMoney(due)} hint={`${open.length} open invoice${open.length === 1 ? "" : "s"}`} href="/portal/my/invoices" tone={due > 0 ? "red" : "green"} />
        <Stat icon={CalendarClock} label="Classes per week" value={routines.length} href="/portal/my/timetable" tone="gold" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title={user.role === "PARENT" ? "Courses" : "My courses"} className="lg:col-span-1">
          {subjects.length ? (
            <ul className="divide-y divide-line">
              {subjects.map(({ subject }) => (
                <li key={subject.id} className="flex items-center gap-3 px-5 py-3.5 sm:px-6">
                  <span className="rounded-full bg-navy-900 px-2.5 py-1 text-[0.7rem] font-bold tracking-wide text-white">{subject.code ?? "—"}</span>
                  <span className="truncate text-sm font-medium text-navy-900">{subject.label}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No courses yet" hint="Ask the school office to add your courses." />
          )}
        </Card>
        <Card title="Coming up in the timetable">
          {routines.length ? (
            <ul className="divide-y divide-line">
              {routines.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm sm:px-6">
                  <span className="font-semibold text-navy-900">{r.subject.code ?? r.subject.label}</span>
                  <span className="text-muted">
                    {DAYS[r.day]} · {r.startTime}–{r.endTime}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No timetable yet" hint="Your school has not published a timetable for your class." />
          )}
        </Card>
        <Notices notices={notices} />
      </div>
    </>
  );
}
