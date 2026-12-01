import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { ActionForm } from "@/components/portal/form";
import { Badge, Card, Empty, PageTitle, fmtDate, fmtMoney } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { can, requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { baseUrl, gatewayMode } from "@/lib/payments";
import { cancelInvoice, createPayLink, recordPayment } from "../../actions";

export const metadata = { title: "Invoice" };

export default async function InvoicePage({ params }: PageProps<"/portal/invoices/[id]">) {
  const user = await requireStaff("view_invoices");
  const { schoolId } = await workContext(user);
  const id = Number((await params).id);
  const inv = id ? await db.invoice.findFirst({ where: { id, student: { schoolId } }, include: { student: true, payments: { orderBy: { paidAt: "desc" } } } }) : null;
  if (!inv) notFound();
  const net = Number(inv.amount) - Number(inv.discount);
  const paid = inv.payments.reduce((t, p) => t + Number(p.amount), 0);
  const due = Math.max(0, net - paid);
  const open = inv.status === "UNPAID" || inv.status === "PARTIAL";
  const mode = await gatewayMode(schoolId);
  const origin = await baseUrl();

  return (
    <>
      <Link href="/portal/invoices" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-navy-900">
        <ArrowLeft className="size-4" /> Invoices
      </Link>
      <PageTitle title={`Invoice ${inv.number}`} sub={inv.label}>
        <Badge value={inv.status} />
        <a href={`/print/invoice/${inv.id}`} className="p-btn-ghost">
          <Printer className="size-4" /> Print invoice
        </a>
        {open && paid === 0 && can(user, "delete_invoices") && (
          <form action={cancelInvoice}>
            <input type="hidden" name="id" value={inv.id} />
            <Submit className="p-btn-danger" confirm="Cancel this invoice? It will stay on record as cancelled.">
              Cancel invoice
            </Submit>
          </form>
        )}
      </PageTitle>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card>
            <dl className="grid gap-px bg-line sm:grid-cols-2">
              {[
                ["Student", <Link key="s" href={`/portal/students/${inv.studentId}`} className="text-sky-600 hover:underline">{inv.student.name}</Link>],
                ["Issued", fmtDate(inv.dateIssued)],
                ["Due date", fmtDate(inv.dueDate)],
                ["Amount", fmtMoney(inv.amount)],
                ["Discount", fmtMoney(inv.discount)],
                ["Net payable", fmtMoney(net)],
                ["Paid so far", fmtMoney(paid)],
                ["Still due", fmtMoney(due)],
              ].map(([k, v]) => (
                <div key={k as string} className="bg-white px-5 py-4">
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="mt-1 font-semibold text-navy-900">{v}</dd>
                </div>
              ))}
            </dl>
            {inv.description && <p className="border-t border-line px-5 py-4 text-sm text-muted">{inv.description}</p>}
          </Card>

          <Card title="Payments">
            {inv.payments.length ? (
              <div className="overflow-x-auto">
                <table className="p-table">
                  <thead>
                    <tr>
                      <th>Receipt</th>
                      <th>Date</th>
                      <th>Method</th>
                      <th>Reference</th>
                      <th>Amount</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {inv.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="font-mono text-xs">{p.receiptNumber}</td>
                        <td className="whitespace-nowrap">{fmtDate(p.paidAt)}</td>
                        <td>{p.method}</td>
                        <td>{p.transactionId ?? "—"}</td>
                        <td className="font-semibold">{fmtMoney(p.amount)}</td>
                        <td className="text-right">
                          <a href={`/print/receipt/${p.id}`} className="text-xs font-semibold text-sky-600 hover:underline">
                            Print receipt
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty title="No payments recorded yet" />
            )}
          </Card>
        </div>

        <div className="space-y-6 self-start">
          {open && (
            <Card title="Online payment">
              <div className="space-y-3 p-5 text-sm">
                <p className="text-muted">
                  {mode.stripe === "off" && mode.paypal === "off"
                    ? "Stripe and PayPal are not connected yet, so the pay page only shows the office contact details. An administrator can connect them under Payment settings."
                    : `Connected: ${[mode.stripe !== "off" ? `Stripe (${mode.stripe})` : null, mode.paypal !== "off" ? `PayPal (${mode.paypal})` : null].filter(Boolean).join(" and ")}.`}
                </p>
                {inv.payToken ? (
                  <>
                    <label className="block">
                      <span className="p-label">Pay link to send to the family</span>
                      <input readOnly value={`${origin}/pay/${inv.payToken}`} className="p-input font-mono text-xs" />
                    </label>
                    <a href={`/pay/${inv.payToken}`} target="_blank" rel="noreferrer" className="p-btn-ghost w-full">
                      Open pay page
                    </a>
                  </>
                ) : (
                  <form action={createPayLink}>
                    <input type="hidden" name="id" value={inv.id} />
                    <Submit className="p-btn-ghost w-full">Create pay link</Submit>
                  </form>
                )}
              </div>
            </Card>
          )}
        {open && can(user, "add_invoices") && (
          <Card title="Record a payment">
            <ActionForm action={recordPayment} className="space-y-3 p-5">
              <input type="hidden" name="invoiceId" value={inv.id} />
              <label className="block">
                <span className="p-label">Amount received (CAD)</span>
                <input name="amount" type="number" step="0.01" min="0.01" max={due.toFixed(2)} defaultValue={due.toFixed(2)} required className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Method</span>
                <select name="method" className="p-input">
                  {["Cash", "E-transfer", "Card", "Cheque", "Bank transfer", "PayPal", "Stripe"].map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="p-label">Reference number</span>
                <input name="transactionId" className="p-input" />
              </label>
              <label className="block">
                <span className="p-label">Note</span>
                <input name="note" className="p-input" />
              </label>
              <Submit className="p-btn-primary w-full">Record payment</Submit>
            </ActionForm>
          </Card>
        )}
        </div>
      </div>
    </>
  );
}
