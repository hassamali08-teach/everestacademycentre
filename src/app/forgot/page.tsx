import type { Metadata } from "next";
import { AuthCard } from "@/components/portal/auth-card";
import { ActionForm } from "@/components/portal/form";
import { Submit } from "@/components/portal/submit";
import { requestReset } from "./actions";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function Forgot() {
  return (
    <AuthCard eyebrow="School portal" title="Forgot your" accent="password?" lead="Enter the email address of your account and we will send you a link to choose a new password.">
      <ActionForm action={requestReset} className="space-y-4">
        <label className="block">
          <span className="p-label">Email</span>
          <input name="email" type="email" required autoComplete="username" className="p-input !py-3" />
        </label>
        <Submit className="p-btn-primary w-full !py-3">Send reset link</Submit>
      </ActionForm>
      <p className="mt-5 text-sm leading-relaxed text-muted">No email after a few minutes? The school office can also set a new password for you.</p>
    </AuthCard>
  );
}
