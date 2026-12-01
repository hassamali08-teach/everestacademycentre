import { Badge, Card, Empty, PageTitle, TableWrap, fmtDate, fmtMoney } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { db } from "@/lib/db";
import { getGateways } from "@/lib/payments";
import { openPayPage } from "../../actions";
import { myRecord } from "../shared";

export const metadata = { title: "Fees & invoices" };

export default async function MyInvoices({ searchParams }: PageProps<"/portal/my/invoices">) {
  const { records, missing, user } = await myRecord(searchParams, "/portal/my/invoices");
  if (!records.length) return missing;
  const invoices = await db.invoice.findMany({ where: { studentId: { in: records.map((r) => r.id) }, status: { not: "CANCELLED" } }, orderBy: { dateIssued: "desc" }, include: { payments: true, student: { include: { session: true } } } });
  const gateways = await getGateways(records[0].schoolId);
  const online = !!gateways.stripe || !!gateways.paypal;
  const due = invoices.reduce((t, i) => t + Number(i.amount) - Number(i.discount) - i.payments.reduce((p, x) => p + Number(x.amount), 0), 0);

  return (
    <>
      <PageTitle title="Fees & invoices" sub="All sessions" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="p-card p-5">
          <p className="text-xs text-muted">Amount due</p>
          <p className={`mt-1 font-semibold tracking-tight text-4xl ${due > 0 ? "text-red-700" : "text-emerald-700"}`}>{fmtMoney(due)}</p>
        </div>
        <div className="p-card p-5 text-sm text-muted">
          <p className="font-semibold text-navy-900">How to pay</p>
          <p className="mt-1">
            {online
              ? "Use Pay online next to an open invoice to pay by card or PayPal. You can also pay through the school office."
              : "Contact the school office to pay an invoice. Your payment shows here as soon as the office records it."}
          </p>
        </div>
      </div>
      <Card>
        {invoices.length ? (
          <TableWrap>
            <table className="p-table">
              <thead>
                <tr>
                  <th>No.</th>
                  {user.role === "PARENT" && <th>Student</th>}
                  <th>For</th>
                  <th>Session</th>
                  <th>Due date</th>
                  <th>Amount</th>
                  <th>Paid</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {invoices.map((i) => (
                  <tr key={i.id}>
                    <td className="font-mono text-xs">{i.number}</td>
                    {user.role === "PARENT" && <td>{i.student.name}</td>}
                    <td className="font-semibold text-navy-900">{i.label}</td>
                    <td className="whitespace-nowrap">{i.student.session.label}</td>
                    <td className="whitespace-nowrap">{fmtDate(i.dueDate)}</td>
                    <td>{fmtMoney(Number(i.amount) - Number(i.discount))}</td>
                    <td>{fmtMoney(i.payments.reduce((t, p) => t + Number(p.amount), 0))}</td>
                    <td>
                      <Badge value={i.status} />
                    </td>
                    <td className="space-y-1.5 text-right">
                      <a href={`/print/invoice/${i.id}`} className="block whitespace-nowrap text-xs font-semibold text-sky-600 hover:underline">
                        Print
                      </a>
                      {i.payments.map((p) => (
                        <a key={p.id} href={`/print/receipt/${p.id}`} className="block whitespace-nowrap text-xs font-semibold text-sky-600 hover:underline">
                          Receipt {p.receiptNumber}
                        </a>
                      ))}
                      {(i.status === "UNPAID" || i.status === "PARTIAL") && online && (
                        <form action={openPayPage}>
                          <input type="hidden" name="id" value={i.id} />
                          <Submit className="p-btn-primary !py-1.5 whitespace-nowrap">Pay online</Submit>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        ) : (
          <Empty title="No invoices" hint="You have no invoices on record." />
        )}
      </Card>
    </>
  );
}
