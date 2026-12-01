import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AuthCard } from "@/components/portal/auth-card";
import { ActionForm } from "@/components/portal/form";
import { Submit } from "@/components/portal/submit";
import { resetPassword, validResetToken } from "../../forgot/actions";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

async function Form({ params }: Pick<PageProps<"/reset/[token]">, "params">) {
  await connection();
  const { token } = await params;
  const row = await validResetToken(token);
  if (!row) {
    return (
      <div className="space-y-4">
        <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">This reset link has expired or was already used.</p>
        <Link href="/forgot" className="p-btn-primary w-full">
          Ask for a new link
        </Link>
      </div>
    );
  }
  return (
    <ActionForm action={resetPassword} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <p className="text-sm text-muted">
        Account: <span className="font-semibold text-navy-900">{row.user.email}</span>
      </p>
      <label className="block">
        <span className="p-label">New password</span>
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className="p-input !py-3" />
        <span className="mt-1 block text-xs text-muted">At least 8 characters.</span>
      </label>
      <label className="block">
        <span className="p-label">Type it again</span>
        <input name="again" type="password" required minLength={8} autoComplete="new-password" className="p-input !py-3" />
      </label>
      <Submit className="p-btn-primary w-full !py-3">Save new password</Submit>
    </ActionForm>
  );
}

export default function Reset({ params }: PageProps<"/reset/[token]">) {
  return (
    <AuthCard eyebrow="School portal" title="Choose a" accent="new password.">
      <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-ice" />}>
        <Form params={params} />
      </Suspense>
    </AuthCard>
  );
}
