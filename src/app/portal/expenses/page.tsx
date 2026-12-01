import { ActionForm } from "@/components/portal/form";
import { Card, Empty, PageTitle, TableWrap, fmtDate, fmtMoney } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { addExpense, deleteExpense } from "../module-actions";

export const metadata = { title: "Expenses" };

const CATEGORIES = ["Salaries", "Rent", "Utilities", "Supplies", "Software", "Marketing", "Maintenance", "Travel", "Other"];

export default async function Expenses({ searchParams }: PageProps<"/portal/expenses">) {
  const user = await requireStaff("view_expenses");
  const { schoolId } = await workContext(user);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date());
  const asked = String((await searchParams).year ?? "");
  const year = /^\d{4}$/.test(asked) ? Number(asked) : Number(today.slice(0, 4));
  const from = new Date(Date.UTC(year, 0, 1));
  const to = new Date(Date.UTC(year + 1, 0, 1));

  const [rows, income, first] = await Promise.all([
    db.expense.findMany({ where: { schoolId, date: { gte: from, lt: to } }, orderBy: [{ date: "desc" }, { id: "desc" }] }),
    db.payment.aggregate({ where: { student: { schoolId }, paidAt: { gte: from, lt: to } }, _sum: { amount: true } }),
    db.expense.findFirst({ where: { schoolId }, orderBy: { date: "asc" }, select: { date: true } }),
  ]);
  const total = rows.reduce((t, r) => t + Number(r.amount), 0);
  const received = Number(income._sum.amount ?? 0);
  const month = today.slice(0, 7);
  const thisMonth = rows.filter((r) => r.date.toISOString().slice(0, 7) === month).reduce((t, r) => t + Number(r.amount), 0);
  const byCategory = [...rows.reduce((m, r) => m.set(r.category ?? "Other", (m.get(r.category ?? "Other") ?? 0) + Number(r.amount)), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const firstYear = first ? first.date.getUTCFullYear() : year;
  const years = Array.from({ length: Number(today.slice(0, 4)) - Math.min(firstYear, year) + 1 }, (_, i) => Number(today.slice(0, 4)) - i);

  return (
    <>
      <PageTitle title="Expenses" sub={`What the school spent in ${year}`}>
        {years.length > 1 && (
          <form className="flex items-center gap-2">
            <select name="year" defaultValue={year} aria-label="Year" className="p-input !w-auto">
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
            <button className="p-btn-ghost">Show</button>
          </form>
        )}
      </PageTitle>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {[
          [`Spent in ${year}`, fmtMoney(total), "text-navy-900"],
          ["Spent this month", fmtMoney(thisMonth), "text-navy-900"],
          [`Fees received in ${year}, less expenses`, fmtMoney(received - total), received - total >= 0 ? "text-emerald-700" : "text-red-700"],
        ].map(([label, value, tone]) => (
          <div key={label} className="p-card p-5">
            <p className="text-xs text-muted">{label}</p>
            <p className={`mt-1 text-3xl font-semibold tracking-tight ${tone}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card title={`Expenses in ${year}`}>
          {rows.length ? (
            <TableWrap>
              <table className="p-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>For</th>
                    <th>Category</th>
                    <th className="text-right">Amount</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap">{fmtDate(r.date)}</td>
                      <td>
                        <span className="font-semibold text-navy-900">{r.label}</span>
                        {r.note && <span className="block text-xs text-muted">{r.note}</span>}
                      </td>
                      <td>{r.category ?? "Other"}</td>
                      <td className="text-right font-semibold">{fmtMoney(r.amount)}</td>
                      <td className="text-right">
                        {can(user, "delete_expenses") && (
                          <form action={deleteExpense}>
                            <input type="hidden" name="id" value={r.id} />
                            <Submit className="text-xs font-semibold text-red-600 hover:underline" confirm={`Delete the expense "${r.label}"?`}>
                              Delete
                            </Submit>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          ) : (
            <Empty title={`No expenses recorded for ${year}`} hint="Add the first one with the form on the right." />
          )}
        </Card>

        <div className="space-y-6 self-start">
          {can(user, "add_expenses") && (
            <Card title="Add an expense">
              <ActionForm action={addExpense} className="space-y-3 p-5">
                <label className="block">
                  <span className="p-label">What was it for?</span>
                  <input name="label" required maxLength={200} className="p-input" />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="p-label">Amount (CAD)</span>
                    <input name="amount" type="number" step="0.01" min="0.01" required className="p-input" />
                  </label>
                  <label className="block">
                    <span className="p-label">Date</span>
                    <input name="date" type="date" required defaultValue={today} className="p-input" />
                  </label>
                </div>
                <label className="block">
                  <span className="p-label">Category</span>
                  <select name="category" className="p-input">
                    {CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="p-label">Note (optional)</span>
                  <input name="note" maxLength={500} className="p-input" />
                </label>
                <Submit className="p-btn-primary w-full">Add expense</Submit>
              </ActionForm>
            </Card>
          )}
          {byCategory.length > 0 && (
            <Card title="By category">
              <ul className="space-y-3 p-5">
                {byCategory.map(([name, amount]) => (
                  <li key={name}>
                    <p className="flex justify-between text-sm">
                      <span className="font-medium text-navy-900">{name}</span>
                      <span className="text-muted">{fmtMoney(amount)}</span>
                    </p>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ice">
                      <div className="h-full rounded-full bg-navy-900" style={{ width: `${Math.max(3, (amount / total) * 100)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
