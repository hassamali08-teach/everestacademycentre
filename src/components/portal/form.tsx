"use client";

import { CheckCircle2, CircleAlert } from "lucide-react";
import { useActionState, type ReactNode } from "react";

export type FormState = { ok?: boolean; message?: string } | null;
export type FormAction = (prev: FormState, data: FormData) => Promise<FormState>;

/** Form wired to a server action, showing the success or error message it returns. */
export function ActionForm({ action, children, className }: { action: FormAction; children: ReactNode; className?: string }) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      {state?.message && (
        <p
          role="status"
          className={`col-span-full mb-4 flex w-full basis-full items-start gap-2 rounded-2xl border px-4 py-3 text-sm ${
            state.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {state.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <CircleAlert className="mt-0.5 size-4 shrink-0" />}
          {state.message}
        </p>
      )}
      {children}
    </form>
  );
}
