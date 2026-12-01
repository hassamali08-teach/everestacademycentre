import { notFound } from "next/navigation";
import { Facts, Letterhead, Sheet } from "@/components/print/sheet";
import { db } from "@/lib/db";
import { cad, longDate, studentForPrint } from "@/lib/print";

export const metadata = { title: "Invoice" };

export default async function PrintInvoice({ params }: PageProps<"/print/invoice/[id]">) {
  const id = Number((await params).id);
  const inv = id ? await db.invoice.findUnique({ where: { id }, include: { payments: { orderBy: { paidAt: "asc" } } } }) : null;
  if (!inv) notFound();
  const { student, staff } = await studentForPrint(inv.studentId, "view_invoices");
  const net = Number(inv.amount) - Number(inv.discount);
  const paid = inv.payments.reduce((t, p) => t + Number(p.amount), 0);
  const due = Math.max(0, net - paid);
  const totals: [string, string][] = [["Subtotal", cad(inv.amount)], ...(Number(inv.discount) > 0 ? ([["Discount", `− ${cad(inv.discount)}`]] as [string, string][]) : []), ["Total", cad(net)], ["Paid", cad(paid)]];

  return (
    <Sheet back={staff ? `/portal/invoices/${inv.id}` : "/portal/my/invoices"} backLabel="Back to invoice">
      <Letterhead school={student.school} title="Invoice" number={inv.number} />
      <div className="mt-7">
        <Facts
          items={[
            ["Billed to", student.name],
            ["Enrollment no.", student.enrollmentNumber ?? "—"],
            ["Session", student.session.label],
            ["Date issued", longDate(inv.dateIssued)],
            ["Due date", longDate(inv.dueDate)],
            ["Status", inv.status === "PAID" ? "Paid" : inv.status === "PARTIAL" ? "Partly paid" : inv.status === "CANCELLED" ? "Cancelled" : "Unpaid"],
          ]}
        />
      </div>

      <table className="mt-8 w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-navy-900 text-[10px] uppercase tracking-wider text-muted">
            <th className="py-2 font-semibold">Description</th>
            <th className="py-2 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-line align-top">
            <td className="py-3">
              <span className="font-semibold text-navy-900">{inv.label}</span>
              {inv.description && <span className="block text-xs text-muted">{inv.description}</span>}
            </td>
            <td className="py-3 text-right">{cad(inv.amount)}</td>
          </tr>
        </tbody>
      </table>

      <dl className="ml-auto mt-4 w-full max-w-xs space-y-1.5">
        {totals.map(([k, v]) => (
          <div key={k} className="flex justify-between">
            <dt className="text-muted">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
        <div className="flex justify-between border-t-2 border-navy-900 pt-2 text-base font-semibold text-navy-900">
          <dt>Amount due (CAD)</dt>
          <dd>{cad(due)}</dd>
        </div>
      </dl>

      {inv.payments.length > 0 && (
        <>
          <h2 className="mt-8 text-[10px] font-semibold uppercase tracking-wider text-muted">Payments received</h2>
          <table className="mt-2 w-full border-collapse text-left">
            <tbody>
              {inv.payments.map((p) => (
                <tr key={p.id} className="border-b border-line">
                  <td className="py-2 font-mono text-xs">{p.receiptNumber}</td>
                  <td className="py-2">{longDate(p.paidAt)}</td>
                  <td className="py-2">{p.method}</td>
                  <td className="py-2 text-right">{cad(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <p className="mt-10 border-t border-line pt-4 text-xs text-muted">Thank you. Questions about this invoice? Contact the school office{student.school.phone ? ` at ${student.school.phone}` : ""}.</p>
    </Sheet>
  );
}
