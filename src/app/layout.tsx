import type { Metadata } from "next";
import { Instrument_Serif, Schibsted_Grotesk } from "next/font/google";
import { site } from "@/lib/site";
import "./globals.css";

const grotesk = Schibsted_Grotesk({ variable: "--font-grotesk", subsets: ["latin"], display: "swap" });
const accent = Instrument_Serif({ variable: "--font-accent", subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });

const live = process.env.SITE_URL === "https://everestacademycentre.com";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "https://everestacademycentre.com"),
  robots: live ? undefined : { index: false, follow: false },
  title: { default: `${site.name} | Ontario High School Programs (OSSD)`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { title: site.name, description: site.description, type: "website", locale: "en_CA", images: ["/images/study-group.webp"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-CA" className={`${grotesk.variable} ${accent.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
