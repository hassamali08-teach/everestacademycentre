import type { InvoiceStatus, Prisma } from "@prisma/client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, Card, Empty, PageTitle, TableWrap, fmtDate, fmtMoney } from "@/components/portal/kit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";

export const metadata = { title: "Fees & invoices" };
const STATUSES: InvoiceStatus[] = ["UNPAID", "PARTIAL", "PAID", "CANCELLED"];

export default async function Invoices({ searchParams }: PageProps<"/portal/invoices">) {
  const user = await requireStaff("view_invoices");
  const { schoolId } = await workContext(user);
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as InvoiceStatus) ? (sp.status as InvoiceStatus) : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const where: Prisma.InvoiceWhereInput = {
    student: { schoolId, ...(q ? { name: { contains: q, mode: "insensitive" } } : {}) },
    ...(status ? { status } : {}),
  };
  const [rows, totals, feeTypes] = await Promise.all([
    db.invoice.findMany({ where, orderBy: { dateIssued: "desc" }, take: 200, include: { student: true, payments: true } }),
    db.invoice.groupBy({ by: ["status"], where: { student: { schoolId } }, _sum: { amount: true }, _count: true }),
    db.feeType.findMany({ where: { schoolId }, orderBy: { label: "asc" } }),
  ]);
  const sum = (s: InvoiceStatus) => totals.find((t) => t.status === s);

  return (
    <>
      <PageTitle title="Fees & invoices" sub="All sessions">
        {can(user, "add_invoices") && (
          <Link href="/portal/invoices/new" className="p-btn-primary">
            <Plus className="size-4" /> New invoice
          </Link>
        )}
      </PageTitle>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {(["UNPAID", "PARTIAL", "PAID"] as const).map((s) => (
          <a key={s} href={`/portal/invoices?status=${s}`} className="p-card p-5 transition hover:shadow-lift">
            <Badge value={s} />
            <p className="mt-3 font-semibold tracking-tight text-3xl text-navy-900">{fmtMoney(sum(s)?._sum.amount ?? 0)}</p>
            <p className="text-xs text-muted">{sum(s)?._count ?? 0} invoices · total invoiced</p>
          </a>
        ))}
      </div>

      <Card>
        <form className="flex flex-wrap gap-3 border-b border-line p-4">
          <input name="q" defaultValue={q} placeholder="Student name" aria-label="Student name" className="p-input max-w-xs" />
          <select name="status" defaultValue={status ?? ""} aria-label="Status" className="p-input !w-auto">
            <option value="">Any status</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s[0] + s.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
          <button className="p-btn-primary">Filter</button>
        </form>
        {rows.length ? (
          <TableWrap>
            <table className="p-table">
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Student</th>
                  <th>For</th>
                  <th>Issued</th>
                  <th>Due</th>
                  <th>Amount</th>
                  <th>Paid</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <Link href={`/portal/invoices/${i.id}`} className="font-mono text-xs font-semibold text-sky-600 hover:underline">
                        {i.number}
                      </Link>
                    </td>
                    <td>
                      <Link href={`/portal/students/${i.studentId}`} className="font-semibold text-navy-900 hover:underline">
                        {i.student.name}
                      </Link>
                    </td>
                    <td>{i.label}</td>
                    <td className="whitespace-nowrap">{fmtDate(i.dateIssued)}</td>
                    <td className="whitespace-nowrap">{fmtDate(i.dueDate)}</td>
                    <td>{fmtMoney(Number(i.amount) - Number(i.discount))}</td>
                    <td>{fmtMoney(i.payments.reduce((t, p) => t + Number(p.amount), 0))}</td>
                    <td>
                      <Badge value={i.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        ) : (
          <Empty title="No invoices match" />
        )}
      </Card>

      <Card title="Fee types" className="mt-6">
        {feeTypes.length ? (
          <ul className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
            {feeTypes.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 bg-white px-5 py-3 text-sm">
                <span>
                  <span className="font-semibold text-navy-900">{f.label}</span>
                  <span className="block text-xs text-muted">{f.period}</span>
                </span>
                <span className="font-semibold text-navy-900">{fmtMoney(f.amount)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="No fee types set up" />
        )}
      </Card>
    </>
  );
}
