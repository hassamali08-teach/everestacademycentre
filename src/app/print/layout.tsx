import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

export const metadata: Metadata = { title: { default: "Print", template: "%s | Everest Academy Centre (Victoria Group Canada)" }, robots: { index: false } };

export default function PrintLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<div className="min-h-dvh bg-sand" />}>{children}</Suspense>;
}
