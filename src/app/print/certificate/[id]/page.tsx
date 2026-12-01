import Image from "next/image";
import Link from "next/link";
import { Sheet, Signature } from "@/components/print/sheet";
import { longDate, studentForPrint } from "@/lib/print";

export const metadata = { title: "Certificate" };

export default async function PrintCertificate({ params, searchParams }: PageProps<"/print/certificate/[id]">) {
  // Certificates are official documents, so only the school office can produce them.
  const { student: s } = await studentForPrint(Number((await params).id), "view_students", true);
  const completion = (await searchParams).type === "completion";
  const courses = s.subjects.map((x) => (x.subject.code ? `${x.subject.code} ${x.subject.label}` : x.subject.label));
  const everest = /everest/i.test(s.school.name);
  const kinds: [string, string, boolean][] = [
    ["Enrolment", "", !completion],
    ["Completion", "?type=completion", completion],
  ];

  return (
    <Sheet back={`/portal/students/${s.id}`} backLabel="Back to student" landscape bare>
      <div className="mb-4 flex gap-2 print:hidden">
        {kinds.map(([label, q, active]) => (
          <Link key={label} href={`/print/certificate/${s.id}${q}`} className={`rounded-full px-4 py-2 text-sm font-semibold ${active ? "bg-navy-900 text-white" : "border border-line bg-white text-navy-900"}`}>
            {label} certificate
          </Link>
        ))}
      </div>
      <div className="relative bg-white p-[9mm] shadow-card [print-color-adjust:exact] print:shadow-none">
        <div className="flex min-h-[172mm] flex-col items-center border-[3px] border-double border-navy-900 px-[16mm] py-[12mm] text-center">
          {everest && <Image src="/brand/logo.png" alt="" width={76} height={76} />}
          <p className="mt-3 text-sm font-semibold uppercase tracking-[0.32em] text-sky-600">{s.school.name}</p>
          <h1 className="mt-5 text-[2.6rem] font-semibold leading-none tracking-[-0.02em] text-navy-900">
            Certificate of <span className="accent">{completion ? "Completion" : "Enrolment"}</span>
          </h1>
          <p className="mt-7 text-sm text-muted">This is to certify that</p>
          <p className="mt-2 border-b border-gold-500 px-10 pb-2 text-[2rem] font-semibold tracking-tight text-navy-900">{s.name}</p>
          <p className="mx-auto mt-5 max-w-[170mm] text-[15px] leading-relaxed text-ink/85">
            {completion ? "has successfully completed" : "is enrolled in"} the {s.session.label} session{s.section ? ` in ${s.section.schoolClass.label} (${s.section.label})` : ""} at {s.school.name}
            {courses.length ? `, ${completion ? "with" : "taking"} the following ${courses.length === 1 ? "course" : "courses"}:` : "."}
          </p>
          {courses.length > 0 && <p className="mx-auto mt-3 max-w-[190mm] text-[13px] font-medium leading-relaxed text-navy-900">{courses.join("  ·  ")}</p>}
          <p className="mt-4 text-xs text-muted">
            Enrollment no. {s.enrollmentNumber ?? "—"}
            {s.dob ? ` · Date of birth ${longDate(s.dob)}` : ""}
          </p>
          <div className="mt-auto flex w-full items-end justify-between pt-8 text-left">
            <Signature label="Principal" />
            <div className="text-center">
              <p className="font-medium text-navy-900">{longDate(new Date())}</p>
              <p className="mt-1.5 border-t border-navy-900/60 px-8 pt-1.5 text-xs text-muted">Date issued</p>
            </div>
            <Signature label="School office" />
          </div>
        </div>
      </div>
    </Sheet>
  );
}
