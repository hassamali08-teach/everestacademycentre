import { cacheLife } from "next/cache";
import { Footer } from "@/components/footer";
import { ScrollProgress } from "@/components/fx";
import { Header } from "@/components/header";

async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const year = await currentYear();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <ScrollProgress />
      <Header />
      <main id="main">{children}</main>
      <Footer year={year} />
    </>
  );
}
