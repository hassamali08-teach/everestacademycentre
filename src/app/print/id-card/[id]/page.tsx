import Image from "next/image";
import { Sheet } from "@/components/print/sheet";
import { longDate, studentForPrint } from "@/lib/print";

export const metadata = { title: "Student ID card" };

export default async function PrintIdCard({ params }: PageProps<"/print/id-card/[id]">) {
  const { student: s, staff } = await studentForPrint(Number((await params).id));
  const initials = s.name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const everest = /everest/i.test(s.school.name);
  const face = "relative h-[54mm] w-[86mm] overflow-hidden rounded-[3mm] border border-navy-900/30 [print-color-adjust:exact]";
  const facts: [string, string][] = [
    ["Enrollment no.", s.enrollmentNumber ?? "—"],
    ["Session", s.session.label],
    ["Date of birth", longDate(s.dob)],
    ["Valid until", longDate(s.session.endDate)],
  ];

  return (
    <Sheet back={staff ? `/portal/students/${s.id}` : "/portal"}>
      <p className="mb-6 text-sm text-muted print:hidden">Standard card size (86 × 54 mm). Print at 100% scale, then cut along the border. Front and back are side by side.</p>
      <div className="flex flex-wrap gap-6">
        <div className={`${face} bg-navy-900 text-white`}>
          <div className="flex items-center gap-2 bg-navy-950 px-[4mm] py-[2.5mm]">
            {everest && <Image src="/brand/logo.png" alt="" width={26} height={26} className="rounded-full bg-white p-0.5" />}
            <p className="text-[10.5px] font-semibold leading-tight tracking-tight">{s.school.name}</p>
            <p className="ml-auto rounded-full bg-gold-500 px-2 py-0.5 text-[7.5px] font-bold uppercase tracking-wider text-navy-950">Student</p>
          </div>
          <div className="flex gap-[4mm] px-[4mm] pt-[3.5mm]">
            <div className="grid size-[19mm] shrink-0 place-items-center rounded-[2mm] bg-white/10 text-[20px] font-semibold text-gold-400 ring-1 ring-white/25">{initials}</div>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold leading-tight">{s.name}</p>
              <p className="mt-0.5 truncate text-[8.5px] text-white/70">{s.section ? `${s.section.schoolClass.label} · ${s.section.label}` : "Student"}</p>
              <dl className="mt-[2.5mm] grid grid-cols-2 gap-x-3 gap-y-1 text-[8px]">
                {facts.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[6.5px] uppercase tracking-wider text-white/55">{k}</dt>
                    <dd className="font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>

        <div className={`${face} bg-white p-[4mm] text-navy-900`}>
          <p className="text-[9px] font-semibold uppercase tracking-wider">If found, please return to</p>
          <p className="mt-1 text-[10px] font-semibold">{s.school.name}</p>
          <p className="text-[8.5px] leading-snug text-muted">{[s.school.address, s.school.phone, s.school.email].filter(Boolean).join(" · ") || "The school office"}</p>
          <p className="mt-[3mm] text-[8px] leading-snug text-muted">This card identifies the holder as a student of the school for the session shown. It is not transferable.</p>
          <div className="absolute inset-x-[4mm] bottom-[4mm] flex items-end justify-between">
            <div className="w-[34mm]">
              <div className="h-[7mm] border-b border-navy-900/60" />
              <p className="mt-0.5 text-[6.5px] uppercase tracking-wider text-muted">Authorised signature</p>
            </div>
            <p className="font-mono text-[8px] text-muted">{s.admissionNumber ?? s.id}</p>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
