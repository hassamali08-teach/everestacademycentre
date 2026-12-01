import { CreditCard, ExternalLink, Lock, ShieldCheck, Wallet } from "lucide-react";
import { ActionForm } from "@/components/portal/form";
import { Badge, Card, PageTitle, fmtDate } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { baseUrl, getGateways } from "@/lib/payments";
import { workContext } from "@/lib/school";
import { disconnectGateway, savePaypal, saveStripe } from "./actions";

export const metadata = { title: "Payment settings" };

function Status({ saved, on, mode }: { saved: boolean; on: boolean; mode?: string }) {
  if (!saved) return <Badge value="INACTIVE" label="Not connected" />;
  if (!on) return <Badge value="PENDING" label="Connected, switched off" />;
  return <Badge value={mode === "live" ? "ACTIVE" : "IN_PROGRESS"} label={mode === "live" ? "Live: taking real payments" : "Test mode: no real money"} />;
}

function Steps({ items }: { items: React.ReactNode[] }) {
  return (
    <ol className="space-y-2.5 text-sm text-muted">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span className="num mt-px text-lg leading-none text-gold-500">{i + 1}</span>
          <span>{item}</span>
        </li>
      ))}
    </ol>
  );
}

const Ext = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 font-semibold text-sky-600 hover:underline">
    {children} <ExternalLink className="size-3" />
  </a>
);

export default async function PaymentSettings() {
  const user = await requireAdmin();
  const { schoolId } = await workContext(user);
  const [school, s, live, origin] = await Promise.all([db.school.findUnique({ where: { id: schoolId } }), db.paymentSetting.findUnique({ where: { schoolId } }), getGateways(schoolId), baseUrl()]);
  const webhookUrl = `${origin}/api/webhooks/stripe`;
  const stripeSaved = !!s?.stripeSecretEnc;
  const paypalSaved = !!s?.paypalSecretEnc && !!s.paypalClientId;
  // Saved and switched on, but the stored key cannot be decrypted (the server's encryption key changed).
  const stripeUnreadable = stripeSaved && s!.stripeEnabled && !live.stripe;
  const paypalUnreadable = paypalSaved && s!.paypalEnabled && !live.paypal;
  const fromEnv = (!stripeSaved && live.stripe) || (!paypalSaved && live.paypal);

  return (
    <>
      <PageTitle title="Payment settings" sub={`Connect ${school?.name ?? "this school"} to Stripe and PayPal so families can pay invoices online. Each school has its own connection.`} />

      <p className="mb-6 flex items-start gap-3 rounded-2xl border border-line bg-white p-4 text-sm text-muted">
        <Lock className="mt-0.5 size-4 shrink-0 text-sky-600" />
        <span>Keys are checked with the provider before they are saved, stored encrypted, and never shown again. Only the last four characters are displayed. To change a key, paste the new one; to keep it, leave the field empty.</span>
      </p>
      {fromEnv && <p className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">A gateway is currently connected through the server’s configuration file. Saving keys here replaces that for this school.</p>}

      <div className="grid gap-6 xl:grid-cols-2">
        {/* ───────── Stripe ───────── */}
        <Card
          title="Stripe (cards)"
          action={<Status saved={stripeSaved || !!live.stripe} on={!!live.stripe} mode={live.stripe?.mode} />}
        >
          <div className="space-y-6 p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-navy-900 text-white">
                <CreditCard className="size-5" />
              </span>
              <Steps
                items={[
                  <>
                    Open <Ext href="https://dashboard.stripe.com/apikeys">Stripe → Developers → API keys</Ext> and copy the <b>Secret key</b>. Use a test key (sk_test_) first.
                  </>,
                  <>
                    In <Ext href="https://dashboard.stripe.com/webhooks">Stripe → Developers → Webhooks</Ext> add an endpoint with the address below and the events <b>checkout.session.completed</b> and <b>checkout.session.async_payment_succeeded</b>, then copy its <b>Signing secret</b>.
                  </>,
                  <>Paste both here, tick “Accept card payments”, and save.</>,
                ]}
              />
            </div>

            <label className="block">
              <span className="p-label">Webhook address to give Stripe</span>
              <input readOnly value={webhookUrl} className="p-input font-mono text-xs" />
            </label>

            {stripeUnreadable && <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">The saved Stripe key can no longer be read, so card payments are off. Enter the secret key again.</p>}

            <ActionForm action={saveStripe} className="space-y-4">
              <label className="block">
                <span className="p-label">Secret key {s?.stripeSecretHint && <span className="font-normal text-muted">(saved, ending {s.stripeSecretHint})</span>}</span>
                <input name="secretKey" type="password" autoComplete="off" placeholder={stripeSaved ? "Leave empty to keep the saved key" : "sk_test_… or sk_live_…"} className="p-input font-mono" />
              </label>
              <label className="block">
                <span className="p-label">Webhook signing secret {s?.stripeWebhookHint ? <span className="font-normal text-muted">(saved, ending {s.stripeWebhookHint})</span> : <span className="font-normal text-muted">(recommended)</span>}</span>
                <input name="webhookSecret" type="password" autoComplete="off" placeholder={s?.stripeWebhookHint ? "Leave empty to keep the saved secret" : "whsec_…"} className="p-input font-mono" />
                <span className="mt-1 block text-xs text-muted">Without it, a payment is still recorded when the payer returns to the site, but not if they close the browser first.</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm font-medium text-navy-900">
                <input type="checkbox" name="enabled" defaultChecked={s?.stripeEnabled ?? true} className="size-4 accent-navy-900" /> Accept card payments on invoices
              </label>
              <Submit>{stripeSaved ? "Save and re-check with Stripe" : "Connect Stripe"}</Submit>
            </ActionForm>

            {stripeSaved && (
              <form action={disconnectGateway} className="border-t border-line pt-4">
                <input type="hidden" name="gateway" value="stripe" />
                <Submit className="text-sm font-semibold text-red-600 hover:underline" confirm="Disconnect Stripe? The saved keys are deleted and card payments stop until you connect again.">
                  Disconnect Stripe and delete the saved keys
                </Submit>
              </form>
            )}
          </div>
        </Card>

        {/* ───────── PayPal ───────── */}
        <Card title="PayPal" action={<Status saved={paypalSaved || !!live.paypal} on={!!live.paypal} mode={live.paypal?.env === "live" ? "live" : "test"} />}>
          <div className="space-y-6 p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-navy-900 text-white">
                <Wallet className="size-5" />
              </span>
              <Steps
                items={[
                  <>
                    Open <Ext href="https://developer.paypal.com/dashboard/applications">PayPal Developer → Apps & Credentials</Ext> and create an app (or open the existing one).
                  </>,
                  <>
                    Choose the <b>Sandbox</b> tab to test or the <b>Live</b> tab for real payments, and copy the <b>Client ID</b> and <b>Secret</b> from that tab.
                  </>,
                  <>Paste both here, choose the matching mode, tick “Accept PayPal payments”, and save.</>,
                ]}
              />
            </div>

            {paypalUnreadable && <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">The saved PayPal secret can no longer be read, so PayPal payments are off. Enter the secret again.</p>}

            <ActionForm action={savePaypal} className="space-y-4">
              <label className="block">
                <span className="p-label">Mode</span>
                <select name="env" defaultValue={s?.paypalEnv ?? "sandbox"} className="p-input">
                  <option value="sandbox">Sandbox (testing, no real money)</option>
                  <option value="live">Live (real payments)</option>
                </select>
              </label>
              <label className="block">
                <span className="p-label">Client ID</span>
                <input name="clientId" autoComplete="off" defaultValue={s?.paypalClientId ?? ""} className="p-input font-mono text-xs" />
              </label>
              <label className="block">
                <span className="p-label">Secret {s?.paypalSecretHint && <span className="font-normal text-muted">(saved, ending {s.paypalSecretHint})</span>}</span>
                <input name="secret" type="password" autoComplete="off" placeholder={paypalSaved ? "Leave empty to keep the saved secret" : ""} className="p-input font-mono" />
              </label>
              <label className="flex items-center gap-2.5 text-sm font-medium text-navy-900">
                <input type="checkbox" name="enabled" defaultChecked={s?.paypalEnabled ?? true} className="size-4 accent-navy-900" /> Accept PayPal payments on invoices
              </label>
              <Submit>{paypalSaved ? "Save and re-check with PayPal" : "Connect PayPal"}</Submit>
            </ActionForm>

            {paypalSaved && (
              <form action={disconnectGateway} className="border-t border-line pt-4">
                <input type="hidden" name="gateway" value="paypal" />
                <Submit className="text-sm font-semibold text-red-600 hover:underline" confirm="Disconnect PayPal? The saved keys are deleted and PayPal payments stop until you connect again.">
                  Disconnect PayPal and delete the saved keys
                </Submit>
              </form>
            )}
          </div>
        </Card>
      </div>

      <p className="mt-6 flex items-start gap-3 text-sm text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
        <span>
          Payments are in Canadian dollars. Card and PayPal details are entered on the provider’s own page and never reach this site.
          {s?.updatedAt ? ` Settings last changed ${fmtDate(s.updatedAt)}.` : ""}
        </span>
      </p>
    </>
  );
}
