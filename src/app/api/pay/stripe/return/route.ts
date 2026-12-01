import { NextResponse } from "next/server";
import { baseUrl, fetchStripeSession, getGateways, invoiceByToken, settleStripeSession } from "@/lib/payments";

/** Stripe sends the payer here after checkout. We ask Stripe whether the session is paid before recording anything. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("t") ?? "";
  const sessionId = url.searchParams.get("session_id") ?? "";
  const origin = await baseUrl();
  const back = (flag: string) => NextResponse.redirect(`${origin}/pay/${encodeURIComponent(token)}?${flag}=1`, 303);

  const invoice = await invoiceByToken(token);
  if (!invoice || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return back("error");
  const { stripe } = await getGateways(invoice.student.schoolId);
  if (!stripe) return back("error");
  try {
    const session = await fetchStripeSession(stripe, sessionId);
    // The session must belong to the invoice behind this pay link.
    if (Number(session.metadata?.invoiceId) !== invoice.id) return back("error");
    const result = await settleStripeSession(session);
    return back(result === "not-paid" ? "pending" : "paid");
  } catch (e) {
    console.error("[payments] stripe return failed for invoice", invoice.id, e);
    return back("error");
  }
}
