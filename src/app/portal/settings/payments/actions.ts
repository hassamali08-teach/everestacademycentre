"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/portal/form";
import { audit, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { paypalToken, stripeMode, stripeRequest } from "@/lib/payments";
import { workContext } from "@/lib/school";
import { decrypt, encrypt, hint } from "@/lib/secrets";

const field = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const fail = (message: string): FormState => ({ ok: false, message });
const done = (message: string): FormState => ({ ok: true, message });
const reason = (e: unknown) => (e instanceof Error ? e.message.replace(/^(Stripe|PayPal): /, "") : "no response");

async function context() {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  return { user, schoolId };
}

/**
 * Saves the Stripe keys. A key field left empty keeps the key that is already saved.
 * The secret key is checked against Stripe before anything is stored.
 */
export async function saveStripe(_: FormState, f: FormData): Promise<FormState> {
  const { user, schoolId } = await context();
  const current = await db.paymentSetting.findUnique({ where: { schoolId } });
  const newSecret = field(f, "secretKey");
  const newWebhook = field(f, "webhookSecret");
  const enabled = f.get("enabled") === "on";

  if (newSecret && !/^(sk|rk)_(test|live)_[A-Za-z0-9]{10,}$/.test(newSecret)) return fail("That does not look like a Stripe secret key. It starts with sk_test_ or sk_live_.");
  if (newWebhook && !/^whsec_[A-Za-z0-9]{10,}$/.test(newWebhook)) return fail("That does not look like a webhook signing secret. It starts with whsec_.");
  const secret = newSecret || decrypt(current?.stripeSecretEnc);
  if (!secret) return fail(current?.stripeSecretEnc ? "The saved key can no longer be read. Enter the secret key again." : "Enter the Stripe secret key.");

  // Ask Stripe whether the key works before saving or switching anything on.
  let account: { id?: string; charges_enabled?: boolean; settings?: { dashboard?: { display_name?: string | null } } };
  try {
    account = await stripeRequest(secret, "account");
  } catch (e) {
    return fail(`Stripe did not accept this key: ${reason(e)}`);
  }

  await db.paymentSetting.upsert({
    where: { schoolId },
    create: { schoolId, stripeEnabled: enabled, stripeSecretEnc: encrypt(secret), stripeSecretHint: hint(secret), ...(newWebhook ? { stripeWebhookEnc: encrypt(newWebhook), stripeWebhookHint: hint(newWebhook) } : {}), updatedById: user.id },
    update: { stripeEnabled: enabled, ...(newSecret ? { stripeSecretEnc: encrypt(newSecret), stripeSecretHint: hint(newSecret) } : {}), ...(newWebhook ? { stripeWebhookEnc: encrypt(newWebhook), stripeWebhookHint: hint(newWebhook) } : {}), updatedById: user.id },
  });
  await audit(user, "payment-settings", "School", schoolId, `stripe ${enabled ? "on" : "off"} ${stripeMode(secret)}${newSecret ? " key changed" : ""}${newWebhook ? " webhook changed" : ""}`);
  revalidatePath("/portal/settings/payments");
  const name = account.settings?.dashboard?.display_name || account.id || "your account";
  const warn = account.charges_enabled === false ? " Stripe reports that this account cannot take charges yet; finish its setup in the Stripe dashboard." : "";
  return done(`Connected to Stripe (${name}, ${stripeMode(secret)} mode). Card payments are ${enabled ? "switched on" : "saved but switched off"}.${warn}`);
}

/** Saves the PayPal keys after checking them with PayPal. An empty secret keeps the saved one. */
export async function savePaypal(_: FormState, f: FormData): Promise<FormState> {
  const { user, schoolId } = await context();
  const current = await db.paymentSetting.findUnique({ where: { schoolId } });
  const clientId = field(f, "clientId") || current?.paypalClientId || "";
  const newSecret = field(f, "secret");
  const env = f.get("env") === "live" ? "live" : "sandbox";
  const enabled = f.get("enabled") === "on";

  if (!clientId) return fail("Enter the PayPal client ID.");
  if (!/^[A-Za-z0-9_-]{20,}$/.test(clientId)) return fail("That does not look like a PayPal client ID.");
  const secret = newSecret || decrypt(current?.paypalSecretEnc);
  if (!secret) return fail(current?.paypalSecretEnc ? "The saved secret can no longer be read. Enter it again." : "Enter the PayPal secret.");

  try {
    await paypalToken({ clientId, secret, env });
  } catch (e) {
    return fail(`PayPal did not accept these keys in ${env} mode: ${reason(e)}. Check that the keys belong to the ${env === "live" ? "Live" : "Sandbox"} tab of your PayPal app.`);
  }

  await db.paymentSetting.upsert({
    where: { schoolId },
    create: { schoolId, paypalEnabled: enabled, paypalEnv: env, paypalClientId: clientId, paypalSecretEnc: encrypt(secret), paypalSecretHint: hint(secret), updatedById: user.id },
    update: { paypalEnabled: enabled, paypalEnv: env, paypalClientId: clientId, ...(newSecret ? { paypalSecretEnc: encrypt(newSecret), paypalSecretHint: hint(newSecret) } : {}), updatedById: user.id },
  });
  await audit(user, "payment-settings", "School", schoolId, `paypal ${enabled ? "on" : "off"} ${env}${newSecret ? " secret changed" : ""}`);
  revalidatePath("/portal/settings/payments");
  return done(`Connected to PayPal (${env} mode). PayPal payments are ${enabled ? "switched on" : "saved but switched off"}.`);
}

/** Removes the saved keys for one gateway and switches it off. */
export async function disconnectGateway(f: FormData) {
  const { user, schoolId } = await context();
  const gateway = f.get("gateway");
  if (gateway === "stripe") {
    await db.paymentSetting.updateMany({ where: { schoolId }, data: { stripeEnabled: false, stripeSecretEnc: null, stripeSecretHint: null, stripeWebhookEnc: null, stripeWebhookHint: null, updatedById: user.id } });
  } else if (gateway === "paypal") {
    await db.paymentSetting.updateMany({ where: { schoolId }, data: { paypalEnabled: false, paypalClientId: null, paypalSecretEnc: null, paypalSecretHint: null, updatedById: user.id } });
  } else return;
  await audit(user, "payment-settings", "School", schoolId, `${gateway} disconnected`);
  revalidatePath("/portal/settings/payments");
}
