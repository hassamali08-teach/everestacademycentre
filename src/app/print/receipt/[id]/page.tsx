import { notFound } from "next/navigation";
import { Facts, Letterhead, Sheet, Signature } from "@/components/print/sheet";
import { db } from "@/lib/db";
import { cad, longDate, studentForPrint } from "@/lib/print";

export const metadata = { title: "Receipt" };

export default async function PrintReceipt({ params }: PageProps<"/print/receipt/[id]">) {
  const id = Number((await params).id);
  const p = id ? await db.payment.findUnique({ where: { id }, include: { invoice: { include: { payments: true } } } }) : null;
  if (!p) notFound();
  const { student, staff } = await studentForPrint(p.studentId, "view_invoices");
  const net = Number(p.invoice.amount) - Number(p.invoice.discount);
  const due = Math.max(0, net - p.invoice.payments.reduce((t, x) => t + Number(x.amount), 0));

  return (
    <Sheet back={staff ? `/portal/invoices/${p.invoiceId}` : "/portal/my/invoices"} backLabel="Back to invoice">
      <Letterhead school={student.school} title="Receipt" number={p.receiptNumber} />
      <div className="mt-7">
        <Facts
          items={[
            ["Received from", student.name],
            ["Enrollment no.", student.enrollmentNumber ?? "—"],
            ["Date", longDate(p.paidAt)],
            ["Payment method", p.method],
            ["Reference", p.transactionId ?? p.gatewayRef ?? "—"],
            ["For invoice", `${p.invoice.number} · ${p.invoice.label}`],
          ]}
        />
      </div>

      <div className="mt-8 rounded-xl border-2 border-navy-900 p-6 text-center">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Amount received (CAD)</p>
        <p className="mt-1 text-4xl font-semibold tracking-tight text-navy-900">{cad(p.amount)}</p>
      </div>

      <dl className="ml-auto mt-5 w-full max-w-xs space-y-1.5">
        <div className="flex justify-between">
          <dt className="text-muted">Invoice total</dt>
          <dd>{cad(net)}</dd>
        </div>
        <div className="flex justify-between font-semibold text-navy-900">
          <dt>Balance still due</dt>
          <dd>{cad(due)}</dd>
        </div>
      </dl>
      {p.note && <p className="mt-5 text-xs text-muted">Note: {p.note}</p>}

      <div className="mt-14 flex justify-end">
        <Signature label="Received by (school office)" />
      </div>
    </Sheet>
  );
}
