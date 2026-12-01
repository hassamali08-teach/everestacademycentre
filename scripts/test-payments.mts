/**
 * Checks the payment logic without contacting Stripe or PayPal:
 *   - webhook signature verification accepts a correct signature and rejects wrong, stale or missing ones
 *   - a confirmed Stripe session is recorded once, even if confirmed twice (return page + webhook)
 *   - unpaid or wrong-currency sessions are not recorded
 * It uses a throwaway invoice on the development database and deletes it afterwards.
 *
 *   node --env-file=.env --conditions=react-server --import tsx scripts/test-payments.mts
 */
import { createHmac } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { amountDue, ensurePayToken, invoiceByToken, isPayable, settleStripeSession, verifyStripeSignature } from "../src/lib/payments";

const db = new PrismaClient();
let failed = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failed++;
};

// ── Signature ──
const secret = "whsec_test_only";
const body = JSON.stringify({ type: "checkout.session.completed" });
const now = Math.floor(Date.now() / 1000);
const sign = (t: number, payload = body, key = secret) => `t=${t},v1=${createHmac("sha256", key).update(`${t}.${payload}`).digest("hex")}`;
check("signature: correct one is accepted", verifyStripeSignature(body, sign(now), secret));
check("signature: wrong secret is rejected", !verifyStripeSignature(body, sign(now, body, "whsec_other"), secret));
check("signature: altered body is rejected", !verifyStripeSignature(body + " ", sign(now), secret));
check("signature: 10-minute-old one is rejected", !verifyStripeSignature(body, sign(now - 600), secret));
check("signature: missing header is rejected", !verifyStripeSignature(body, null, secret));

// ── Recording ──
if (!process.env.DATABASE_URL?.includes("everest_dev")) throw new Error("Refusing to run: this test writes records and must use the development database.");
const student = await db.student.findFirstOrThrow({ orderBy: { id: "asc" } });
const invoice = await db.invoice.create({ data: { studentId: student.id, number: `TEST-${Date.now()}`, label: "Payment logic test", amount: 150, discount: 25, dateIssued: new Date() } });
try {
  const token = await ensurePayToken(invoice.id);
  check("pay link: token is 48 hex characters and stable", /^[a-f0-9]{48}$/.test(token) && token === (await ensurePayToken(invoice.id)));
  const loaded = await invoiceByToken(token);
  check("pay link: finds the invoice, due is amount less discount (125.00)", !!loaded && amountDue(loaded) === 125 && isPayable(loaded));
  check("pay link: malformed token finds nothing", (await invoiceByToken("nope")) === null);

  const session = (over: Record<string, unknown>) => ({ id: "cs_test_x", url: null, payment_status: "paid", amount_total: 5000, currency: "cad", payment_intent: `pi_test_${invoice.id}_a`, metadata: { invoiceId: String(invoice.id) }, ...over }) as Parameters<typeof settleStripeSession>[0];

  check("unpaid session is not recorded", (await settleStripeSession(session({ payment_status: "unpaid" }))) === "not-paid");
  let wrongCurrency = false;
  try {
    await settleStripeSession(session({ currency: "usd" }));
  } catch {
    wrongCurrency = true;
  }
  check("wrong-currency session is refused", wrongCurrency);
  check("no payment rows after refused sessions", (await db.payment.count({ where: { invoiceId: invoice.id } })) === 0);

  check("partial payment (50.00) is recorded", (await settleStripeSession(session({}))) === "recorded");
  check("same payment confirmed again is ignored", (await settleStripeSession(session({}))) === "already-recorded");
  let after = await db.invoice.findUniqueOrThrow({ where: { id: invoice.id }, include: { payments: true } });
  check("one payment row, invoice PARTIAL, 75.00 still due", after.payments.length === 1 && after.status === "PARTIAL" && amountDue(after) === 75);

  // Two confirmations arriving at the same moment (return page and webhook together).
  const final = session({ amount_total: 7500, payment_intent: `pi_test_${invoice.id}_b` });
  const both = await Promise.all([settleStripeSession(final), settleStripeSession(final)]);
  after = await db.invoice.findUniqueOrThrow({ where: { id: invoice.id }, include: { payments: true } });
  check("simultaneous confirmations record once", both.filter((r) => r === "recorded").length === 1 && after.payments.length === 2);
  check("invoice is PAID with nothing due", after.status === "PAID" && amountDue(after) === 0);
  const reloaded = await invoiceByToken(token);
  check("paid invoice is no longer payable", !!reloaded && !isPayable(reloaded));
  check("receipt numbers are different", new Set(after.payments.map((p) => p.receiptNumber)).size === 2);
} finally {
  await db.payment.deleteMany({ where: { invoiceId: invoice.id } });
  await db.auditLog.deleteMany({ where: { entity: "Invoice", entityId: String(invoice.id) } });
  await db.invoice.delete({ where: { id: invoice.id } });
  await db.$disconnect();
}
console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
process.exitCode = failed ? 1 : 0;
