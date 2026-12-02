import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckCircle2, CreditCard, Lock, ShieldCheck } from "lucide-react";
import { ActionForm } from "@/components/portal/form";
import { fmtDate, fmtMoney } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { amountDue, getGateways, invoiceByToken, isPayable } from "@/lib/payments";
import { site } from "@/lib/site";
import { startOnlinePayment } from "../actions";

export const metadata: Metadata = { title: "Pay invoice", robots: { index: false, follow: false } };

async function PayCard({ params, searchParams }: PageProps<"/pay/[token]">) {
  await connection();
  const { token } = await params;
  const sp = await searchParams;
  const invoice = await invoiceByToken(token);

  if (!invoice || invoice.status === "CANCELLED") {
    return (
      <div className="p-8 text-center">
        <h1 className="font-semibold tracking-tight text-3xl text-navy-900">This payment link is not valid</h1>
        <p className="mt-3 text-muted">It may have been replaced or the invoice was cancelled. Please contact the school office for a new link.</p>
        <p className="mt-6 text-sm">
          <a href={site.phoneHref} className="font-semibold text-sky-600 hover:underline">
            {site.phone}
          </a>{" "}
          or{" "}
          <a href={`mailto:${site.email}`} className="font-semibold text-sky-600 hover:underline">
            {site.email}
          </a>
        </p>
      </div>
    );
  }

  const due = amountDue(invoice);
  const paid = invoice.payments.reduce((t, p) => t + Number(p.amount), 0);
  const net = Number(invoice.amount) - Number(invoice.discount);
  const payable = isPayable(invoice);
  const gateways = await getGateways(invoice.student.schoolId);
  const hasStripe = !!gateways.stripe;
  const hasPaypal = !!gateways.paypal;
  const mode = { stripe: gateways.stripe?.mode ?? "off", paypal: gateways.paypal?.env ?? "off" };
  const testing = mode.stripe === "test" || mode.paypal === "sandbox";
  const last = [...invoice.payments].sort((a, b) => +b.paidAt - +a.paidAt)[0];

  return (
    <>
      <div className="border-b border-line p-7 sm:p-9">
        <p className="text-sm text-muted">{invoice.student.school.name}</p>
        <h1 className="mt-1 font-semibold tracking-tight text-3xl text-navy-900">Invoice {invoice.number}</h1>
        <p className="mt-1 text-ink/80">{invoice.label}</p>
      </div>

      <dl className="divide-y divide-line px-7 text-sm sm:px-9">
        {[
          ["Student", invoice.student.name],
          ["Issued", fmtDate(invoice.dateIssued)],
          ...(invoice.dueDate ? [["Due date", fmtDate(invoice.dueDate)]] : []),
          ["Invoice total", fmtMoney(net)],
          ...(paid > 0 ? [["Already paid", fmtMoney(paid)]] : []),
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-3">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right font-medium text-navy-900">{v}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 py-5">
          <dt className="font-semibold text-navy-900">{payable ? "Amount to pay" : "Balance"}</dt>
          <dd className="font-semibold tracking-tight text-4xl text-navy-900">
            {fmtMoney(due)} <span className="text-sm font-sans text-muted">CAD</span>
          </dd>
        </div>
      </dl>

      <div className="border-t border-line bg-ice/50 p-7 sm:p-9">
        {sp.paid && !payable && (
          <p role="status" className="mb-5 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            <span>
              Payment received. Thank you.{last ? ` Your receipt number is ${last.receiptNumber}.` : ""}
            </span>
          </p>
        )}
        {sp.pending && payable && (
          <p role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            We have not received confirmation of your payment yet. If you completed it, this page will update within a few minutes; you have not been charged twice.
          </p>
        )}
        {sp.cancelled && payable && <p className="mb-5 rounded-xl border border-line bg-white px-4 py-3 text-sm text-muted">Payment cancelled. Nothing was charged.</p>}
        {sp.error && <p className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">We could not confirm that payment. Please try again, or contact the school office if you were charged.</p>}

        {!payable ? (
          <p className="flex items-center gap-2 font-semibold text-emerald-700">
            <CheckCircle2 className="size-5" /> This invoice is paid in full.
          </p>
        ) : hasStripe || hasPaypal ? (
          <ActionForm action={startOnlinePayment} className="space-y-3">
            <input type="hidden" name="token" value={token} />
            {hasStripe && (
              <Submit name="gateway" value="stripe" className="p-btn-primary w-full !py-3.5 text-base">
                <CreditCard className="size-5" /> Pay {fmtMoney(due)} by card
              </Submit>
            )}
            {hasPaypal && (
              <Submit name="gateway" value="paypal" className={`p-btn w-full !py-3.5 text-base ${hasStripe ? "border border-line bg-white text-navy-900 hover:border-navy-900/40" : "bg-navy-900 text-white hover:bg-navy-800"}`}>
                Pay {fmtMoney(due)} with PayPal
              </Submit>
            )}
            <p className="flex items-center justify-center gap-2 pt-2 text-xs text-muted">
              <Lock className="size-3.5" /> You pay on the provider’s secure page. Card details are never stored by the school.
            </p>
            {testing && <p className="rounded-lg bg-amber-100 px-3 py-2 text-center text-xs font-semibold text-amber-800">Test mode: no real money is taken.</p>}
          </ActionForm>
        ) : (
          <div className="text-sm text-muted">
            <p className="font-semibold text-navy-900">This invoice is paid through the school office</p>
            <p className="mt-1">
              Please contact the school office to pay this invoice: <a href={site.phoneHref} className="font-semibold text-sky-600 hover:underline">{site.phone}</a>.
            </p>
          </div>
        )}
      </div>
    </>
  );
}

export default function PayPage(props: PageProps<"/pay/[token]">) {
  return (
    <div className="grid min-h-dvh place-items-center bg-ice px-4 py-10">
      <div className="w-full max-w-lg">
        <Link href="/" className="mb-6 flex items-center justify-center gap-3">
          <Image src="/brand/logo.png" alt="" width={44} height={44} />
          <span className="font-semibold tracking-tight text-xl text-navy-900">{site.name}</span>
        </Link>
        <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-lift">
          <Suspense fallback={<div className="h-96 animate-pulse bg-white" />}>
            <PayCard {...props} />
          </Suspense>
        </div>
        <p className="mt-5 flex items-center justify-center gap-2 text-xs text-muted">
          <ShieldCheck className="size-4" /> Secure payment for {site.name}
        </p>
      </div>
    </div>
  );
}
