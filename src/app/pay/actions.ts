"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/portal/form";
import { createPaypalOrder, createStripeCheckout, getGateways, invoiceByToken, isPayable } from "@/lib/payments";

/** Sends the payer to Stripe or PayPal to pay what is still due on the invoice behind this pay link. */
export async function startOnlinePayment(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  const gateway = String(form.get("gateway") ?? "");
  const invoice = await invoiceByToken(token);
  if (!invoice) return { message: "This payment link is not valid. Please ask the school office for a new one." };
  if (!isPayable(invoice)) return { message: "This invoice has nothing left to pay." };
  const gateways = await getGateways(invoice.student.schoolId);

  let url: string;
  try {
    if (gateway === "stripe" && gateways.stripe) url = await createStripeCheckout(gateways.stripe, invoice, token);
    else if (gateway === "paypal" && gateways.paypal) url = await createPaypalOrder(gateways.paypal, invoice, token);
    else return { message: "That payment method is not available right now." };
  } catch (e) {
    console.error("[payments] could not start", gateway, "for invoice", invoice.id, e);
    return { message: "We could not reach the payment provider. Nothing was charged. Please try again in a moment." };
  }
  redirect(url);
}
