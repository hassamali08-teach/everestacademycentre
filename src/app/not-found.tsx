import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container-x grid min-h-[60vh] place-items-center py-24 text-center">
      <div>
        <p className="font-semibold tracking-tight text-8xl text-sky-300">404</p>
        <h1 className="h-section mt-4 text-navy-900">This page has moved or does not exist.</h1>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-primary">
            Back to home
          </Link>
          <Link href="/courses" className="btn-ghost">
            Browse courses
          </Link>
        </div>
      </div>
    </section>
  );
}
