import { NextResponse } from "next/server";
import { baseUrl, capturePaypalOrder, getGateways, invoiceByToken } from "@/lib/payments";

/** PayPal sends the payer here after they approve. The money only moves when we capture the order. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("t") ?? "";
  const orderId = url.searchParams.get("token") ?? ""; // PayPal names its order id "token"
  const origin = await baseUrl();
  const back = (flag: string) => NextResponse.redirect(`${origin}/pay/${encodeURIComponent(token)}?${flag}=1`, 303);

  const invoice = await invoiceByToken(token);
  if (!invoice || !orderId) return back("error");
  const { paypal } = await getGateways(invoice.student.schoolId);
  if (!paypal) return back("error");
  try {
    const result = await capturePaypalOrder(paypal, orderId);
    return back(result === "not-paid" ? "pending" : "paid");
  } catch (e) {
    console.error("[payments] paypal capture failed for invoice", invoice.id, e);
    return back("error");
  }
}
