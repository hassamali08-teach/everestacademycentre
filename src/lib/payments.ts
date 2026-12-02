import { site } from "./site";
import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { db } from "./db";
import { nextNumber } from "./numbers";
import { notifyPaymentReceived } from "./notify";
import { decrypt } from "./secrets";

/**
 * Online payments for invoices, through Stripe Checkout and PayPal.
 *
 * Each school connects its own Stripe and PayPal accounts in the portal (Payment settings).
 * Keys are stored encrypted in the PaymentSetting table. For a school with nothing saved there,
 * the environment variables STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET and PAYPAL_CLIENT_ID /
 * PAYPAL_CLIENT_SECRET / PAYPAL_ENV are used instead, if present.
 *
 * Card and PayPal details never touch this server: the payer is sent to the gateway's own page,
 * and a payment is only recorded after the gateway confirms it.
 */

export const CURRENCY = "CAD";

export type StripeConfig = { secret: string; webhookSecret: string | null; mode: "test" | "live" };
export type PaypalConfig = { clientId: string; secret: string; env: "sandbox" | "live" };
export type Gateways = { stripe: StripeConfig | null; paypal: PaypalConfig | null };

export const stripeMode = (secret: string): "test" | "live" => (/^(sk|rk)_live_/.test(secret) ? "live" : "test");

/** The payment gateways that are connected and switched on for a school. */
export async function getGateways(schoolId: number): Promise<Gateways> {
  // The school has asked for no online payments at all: every pay page shows the office contact details instead.
  if (!site.features.onlinePayments) return { stripe: null, paypal: null };
  const s = await db.paymentSetting.findUnique({ where: { schoolId } });
  let stripe: StripeConfig | null = null;
  let paypal: PaypalConfig | null = null;

  if (s?.stripeSecretEnc) {
    const secret = s.stripeEnabled ? decrypt(s.stripeSecretEnc) : null;
    if (secret) stripe = { secret, webhookSecret: decrypt(s.stripeWebhookEnc), mode: stripeMode(secret) };
  } else if (process.env.STRIPE_SECRET_KEY) {
    stripe = { secret: process.env.STRIPE_SECRET_KEY, webhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? null, mode: stripeMode(process.env.STRIPE_SECRET_KEY) };
  }

  if (s?.paypalSecretEnc && s.paypalClientId) {
    const secret = s.paypalEnabled ? decrypt(s.paypalSecretEnc) : null;
    if (secret) paypal = { clientId: s.paypalClientId, secret, env: s.paypalEnv === "live" ? "live" : "sandbox" };
  } else if (process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET) {
    paypal = { clientId: process.env.PAYPAL_CLIENT_ID, secret: process.env.PAYPAL_CLIENT_SECRET, env: process.env.PAYPAL_ENV === "live" ? "live" : "sandbox" };
  }
  return { stripe, paypal };
}

export async function gatewayMode(schoolId: number) {
  const g = await getGateways(schoolId);
  return { stripe: g.stripe?.mode ?? ("off" as const), paypal: g.paypal?.env ?? ("off" as const) };
}

/** Public address of this site, used for the pages the gateway sends the payer back to. */
export async function baseUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

// ───────── Invoices ─────────

const invoiceInclude = { payments: true, student: { include: { school: true } } } as const;

export async function invoiceByToken(token: string) {
  if (!/^[a-f0-9]{48}$/.test(token)) return null;
  return db.invoice.findUnique({ where: { payToken: token }, include: invoiceInclude });
}

export type PayableInvoice = NonNullable<Awaited<ReturnType<typeof invoiceByToken>>>;

/** What is still owed on an invoice, in dollars, rounded to cents. */
export function amountDue(inv: { amount: unknown; discount: unknown; payments: { amount: unknown }[] }) {
  const due = Number(inv.amount) - Number(inv.discount) - inv.payments.reduce((t, p) => t + Number(p.amount), 0);
  return Math.max(0, Math.round(due * 100) / 100);
}

export const isPayable = (inv: PayableInvoice) => (inv.status === "UNPAID" || inv.status === "PARTIAL") && amountDue(inv) > 0;

/** Returns the invoice's pay-link token, creating one the first time. */
export async function ensurePayToken(invoiceId: number) {
  const inv = await db.invoice.findUnique({ where: { id: invoiceId }, select: { payToken: true } });
  if (!inv) throw new Error("Invoice not found.");
  if (inv.payToken) return inv.payToken;
  const payToken = randomBytes(24).toString("hex");
  await db.invoice.update({ where: { id: invoiceId }, data: { payToken } });
  return payToken;
}

/**
 * Records a payment the gateway has confirmed. Safe to call more than once for the same
 * gateway reference (the return page and the webhook can both arrive): the second call does nothing.
 */
export async function recordGatewayPayment(input: { invoiceId: number; amount: number; method: "Stripe" | "PayPal"; gatewayRef: string; payer?: string | null }) {
  if (await db.payment.findUnique({ where: { gatewayRef: input.gatewayRef } })) return "already-recorded" as const;
  const inv = await db.invoice.findUnique({ where: { id: input.invoiceId }, include: invoiceInclude });
  if (!inv) throw new Error(`Payment ${input.gatewayRef} refers to a missing invoice ${input.invoiceId}.`);
  const dueBefore = amountDue(inv);
  const receiptNumber = await nextNumber(inv.student.schoolId, "lastReceiptNo");
  try {
    const [payment] = await db.$transaction([
      db.payment.create({
        data: {
          invoiceId: inv.id,
          studentId: inv.studentId,
          amount: input.amount,
          method: input.method,
          transactionId: input.gatewayRef,
          gatewayRef: input.gatewayRef,
          note: input.payer ? `Paid online by ${input.payer}` : "Paid online",
          receiptNumber,
        },
      }),
      db.invoice.update({ where: { id: inv.id }, data: { status: input.amount >= dueBefore - 0.001 ? "PAID" : "PARTIAL" } }),
      db.auditLog.create({ data: { action: "online-payment", entity: "Invoice", entityId: String(inv.id), detail: `${input.method} ${input.amount.toFixed(2)} ${input.gatewayRef}` } }),
    ]);
    notifyPaymentReceived(payment.id);
  } catch (e) {
    // A unique-constraint error means the other confirmation path recorded it a moment earlier.
    if (e && typeof e === "object" && "code" in e && (e as { code: string }).code === "P2002") return "already-recorded" as const;
    throw e;
  }
  return "recorded" as const;
}

// ───────── Stripe ─────────

export async function stripeRequest<T>(secret: string, path: string, body?: Record<string, string>): Promise<T> {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${secret}`, ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body: body ? new URLSearchParams(body) : undefined,
    cache: "no-store",
  });
  const json = (await res.json()) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(`Stripe: ${json.error?.message ?? res.statusText}`);
  return json;
}

type StripeSession = {
  id: string;
  url: string | null;
  payment_status: string;
  amount_total: number | null;
  currency: string | null;
  payment_intent: string | null;
  metadata: Record<string, string> | null;
  customer_details?: { email?: string | null } | null;
};

/** Creates a Stripe Checkout page for the amount still due and returns its address. */
export async function createStripeCheckout(cfg: StripeConfig, inv: PayableInvoice, token: string) {
  const origin = await baseUrl();
  const cents = Math.round(amountDue(inv) * 100);
  const session = await stripeRequest<StripeSession>(cfg.secret, "checkout/sessions", {
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": CURRENCY.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(cents),
    "line_items[0][price_data][product_data][name]": `${inv.label} (invoice ${inv.number})`,
    "line_items[0][price_data][product_data][description]": `${inv.student.school.name}, student ${inv.student.name}`,
    client_reference_id: String(inv.id),
    "metadata[invoiceId]": String(inv.id),
    "payment_intent_data[metadata][invoiceId]": String(inv.id),
    ...(inv.student.email ? { customer_email: inv.student.email } : {}),
    success_url: `${origin}/api/pay/stripe/return?session_id={CHECKOUT_SESSION_ID}&t=${token}`,
    cancel_url: `${origin}/pay/${token}?cancelled=1`,
  });
  if (!session.url) throw new Error("Stripe did not return a checkout page.");
  return session.url;
}

/** Records a Stripe Checkout session if (and only if) Stripe says it is paid. */
export async function settleStripeSession(session: StripeSession) {
  const invoiceId = Number(session.metadata?.invoiceId);
  if (session.payment_status !== "paid" || !invoiceId || !session.amount_total || !session.payment_intent) return "not-paid" as const;
  if (session.currency?.toUpperCase() !== CURRENCY) throw new Error(`Stripe session ${session.id} is in ${session.currency}, expected ${CURRENCY}.`);
  return recordGatewayPayment({ invoiceId, amount: session.amount_total / 100, method: "Stripe", gatewayRef: session.payment_intent, payer: session.customer_details?.email });
}

export const fetchStripeSession = (cfg: StripeConfig, id: string) => stripeRequest<StripeSession>(cfg.secret, `checkout/sessions/${encodeURIComponent(id)}`);

/** Checks the Stripe-Signature header of a webhook call (HMAC-SHA256 over "timestamp.body"). */
export function verifyStripeSignature(payload: string, header: string | null, secret: string, toleranceSeconds = 300) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const timestamp = Number(parts.t);
  const given = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!timestamp || !given.length) return false;
  if (Math.abs(Date.now() / 1000 - timestamp) > toleranceSeconds) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex"));
  return given.some((sig) => {
    const candidate = Buffer.from(sig);
    return candidate.length === expected.length && timingSafeEqual(candidate, expected);
  });
}

/** Every webhook signing secret in use: one per school that saved one, plus the environment's. */
export async function stripeWebhookSecrets() {
  const rows = await db.paymentSetting.findMany({ where: { stripeWebhookEnc: { not: null } }, select: { stripeWebhookEnc: true } });
  const secrets = rows.map((r) => decrypt(r.stripeWebhookEnc)).filter((s): s is string => !!s);
  if (process.env.STRIPE_WEBHOOK_SECRET) secrets.push(process.env.STRIPE_WEBHOOK_SECRET);
  return secrets;
}

// ───────── PayPal ─────────

const paypalHost = (env: "sandbox" | "live") => (env === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com");

export async function paypalToken(cfg: PaypalConfig) {
  const auth = Buffer.from(`${cfg.clientId}:${cfg.secret}`).toString("base64");
  const res = await fetch(`${paypalHost(cfg.env)}/v1/oauth2/token`, { method: "POST", headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=client_credentials", cache: "no-store" });
  const json = (await res.json().catch(() => ({}))) as { access_token?: string; error_description?: string };
  if (!res.ok || !json.access_token) throw new Error(`PayPal: ${json.error_description ?? "could not sign in with these keys"}`);
  return json.access_token;
}

async function paypal<T>(cfg: PaypalConfig, path: string, body?: unknown, idempotencyKey?: string, method: "POST" | "GET" = "POST"): Promise<T> {
  const res = await fetch(`${paypalHost(cfg.env)}${path}`, {
    method,
    headers: { Authorization: `Bearer ${await paypalToken(cfg)}`, "Content-Type": "application/json", ...(idempotencyKey ? { "PayPal-Request-Id": idempotencyKey } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const json = (await res.json()) as T & { message?: string; details?: { issue?: string; description?: string }[] };
  if (!res.ok) throw Object.assign(new Error(`PayPal: ${json.details?.[0]?.description ?? json.message ?? res.statusText}`), { issue: json.details?.[0]?.issue });
  return json;
}

type PaypalOrder = {
  id: string;
  status: string;
  links?: { rel: string; href: string }[];
  payer?: { email_address?: string };
  purchase_units?: { custom_id?: string; payments?: { captures?: { id: string; status: string; amount: { value: string; currency_code: string }; custom_id?: string }[] } }[];
};

/** Creates a PayPal order for the amount still due and returns the approval page address. */
export async function createPaypalOrder(cfg: PaypalConfig, inv: PayableInvoice, token: string) {
  const origin = await baseUrl();
  const order = await paypal<PaypalOrder>(cfg, "/v2/checkout/orders", {
    intent: "CAPTURE",
    purchase_units: [
      {
        reference_id: `invoice-${inv.id}`,
        custom_id: String(inv.id),
        invoice_id: `${inv.number}-${Date.now().toString(36)}`,
        description: `${inv.label} (invoice ${inv.number})`.slice(0, 127),
        amount: { currency_code: CURRENCY, value: amountDue(inv).toFixed(2) },
      },
    ],
    payment_source: {
      paypal: {
        experience_context: {
          brand_name: inv.student.school.name.slice(0, 127),
          user_action: "PAY_NOW",
          shipping_preference: "NO_SHIPPING",
          return_url: `${origin}/api/pay/paypal/return?t=${token}`,
          cancel_url: `${origin}/pay/${token}?cancelled=1`,
        },
      },
    },
  });
  const approve = order.links?.find((l) => l.rel === "payer-action" || l.rel === "approve")?.href;
  if (!approve) throw new Error("PayPal did not return an approval page.");
  return approve;
}

/** Captures an approved PayPal order and records it when PayPal reports the capture as completed. */
export async function capturePaypalOrder(cfg: PaypalConfig, orderId: string) {
  if (!/^[A-Z0-9]{10,25}$/.test(orderId)) return "not-paid" as const;
  let order: PaypalOrder;
  try {
    order = await paypal<PaypalOrder>(cfg, `/v2/checkout/orders/${orderId}/capture`, undefined, `capture-${orderId}`);
  } catch (e) {
    // A refresh of the return page asks to capture twice; PayPal answers that it is already captured.
    // Read the order back instead, so the payment is still recorded if the first attempt was cut short.
    if ((e as { issue?: string }).issue !== "ORDER_ALREADY_CAPTURED") throw e;
    order = await paypal<PaypalOrder>(cfg, `/v2/checkout/orders/${orderId}`, undefined, undefined, "GET");
  }
  const unit = order.purchase_units?.[0];
  const capture = unit?.payments?.captures?.[0];
  const invoiceId = Number(capture?.custom_id ?? unit?.custom_id);
  if (!capture || capture.status !== "COMPLETED" || !invoiceId) return "not-paid" as const;
  if (capture.amount.currency_code !== CURRENCY) throw new Error(`PayPal capture ${capture.id} is in ${capture.amount.currency_code}, expected ${CURRENCY}.`);
  return recordGatewayPayment({ invoiceId, amount: Number(capture.amount.value), method: "PayPal", gatewayRef: capture.id, payer: order.payer?.email_address });
}
