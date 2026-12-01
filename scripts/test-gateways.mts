/**
 * Checks the encrypted payment settings on the development database, without contacting Stripe or PayPal.
 *   node --conditions=react-server --import tsx scripts/test-gateways.mts
 */
import { PrismaClient } from "@prisma/client";
import { getGateways } from "../src/lib/payments";
import { decrypt, encrypt, hint } from "../src/lib/secrets";

const db = new PrismaClient();
if (!process.env.DATABASE_URL?.includes("everest_dev")) throw new Error("Refusing to run: this test writes settings and must use the development database.");
let failed = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failed++;
};
const [a, b] = await db.school.findMany({ orderBy: { id: "asc" }, take: 2 });
const before = await db.paymentSetting.findMany();
await db.paymentSetting.deleteMany();
for (const k of ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "PAYPAL_CLIENT_ID", "PAYPAL_CLIENT_SECRET"]) delete process.env[k];
try {
  const secret = "sk_test_" + "a".repeat(24);
  const boxed = encrypt(secret);
  check("a key is not stored in readable form", !boxed.includes(secret) && boxed.startsWith("v1:"));
  check("it decrypts back to the same key", decrypt(boxed) === secret);
  check("the same key encrypts differently each time", encrypt(secret) !== boxed);
  check("a tampered value is rejected, not misread", decrypt(boxed.slice(0, -4) + "AAAA") === null && decrypt("garbage") === null && decrypt(null) === null);
  check("the hint shows only the last four characters", hint(secret) === "…aaaa");

  check("nothing connected: both gateways are off", JSON.stringify(await getGateways(a.id)) === '{"stripe":null,"paypal":null}');
  await db.paymentSetting.create({ data: { schoolId: a.id, stripeEnabled: true, stripeSecretEnc: boxed, stripeSecretHint: hint(secret), stripeWebhookEnc: encrypt("whsec_" + "b".repeat(20)) } });
  let g = await getGateways(a.id);
  check("saved and switched on: Stripe is used in test mode with its webhook secret", g.stripe?.secret === secret && g.stripe.mode === "test" && g.stripe.webhookSecret === "whsec_" + "b".repeat(20) && g.paypal === null);
  check("the other school is not affected", (await getGateways(b.id)).stripe === null);
  await db.paymentSetting.update({ where: { schoolId: a.id }, data: { stripeEnabled: false } });
  check("saved but switched off: Stripe is off", (await getGateways(a.id)).stripe === null);
  await db.paymentSetting.update({ where: { schoolId: a.id }, data: { stripeEnabled: true, stripeSecretEnc: encrypt("sk_live_" + "c".repeat(24)) } });
  check("a live key is reported as live mode", (await getGateways(a.id)).stripe?.mode === "live");
  await db.paymentSetting.update({ where: { schoolId: a.id }, data: { stripeSecretEnc: "v1:AAAA:AAAA:AAAA" } });
  check("an unreadable saved key turns Stripe off instead of crashing", (await getGateways(a.id)).stripe === null);
  await db.paymentSetting.update({ where: { schoolId: a.id }, data: { paypalEnabled: true, paypalEnv: "live", paypalClientId: "A".repeat(40), paypalSecretEnc: encrypt("paypal-secret") } });
  g = await getGateways(a.id);
  check("PayPal settings are read with their mode", g.paypal?.clientId === "A".repeat(40) && g.paypal.secret === "paypal-secret" && g.paypal.env === "live");
  process.env.STRIPE_SECRET_KEY = "sk_test_fromenv";
  check("server config is only a fallback for a school with nothing saved", (await getGateways(b.id)).stripe?.secret === "sk_test_fromenv" && (await getGateways(a.id)).stripe === null);
} finally {
  await db.paymentSetting.deleteMany();
  if (before.length) await db.paymentSetting.createMany({ data: before });
  await db.$disconnect();
}
console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
process.exitCode = failed ? 1 : 0;
