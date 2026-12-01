import { redirect } from "next/navigation";
import { Card, Empty } from "@/components/portal/kit";
import { isStaff, requireUser } from "@/lib/auth";
import { myStudents } from "@/lib/school";

/** The student record a student or parent is looking at, plus a switcher for other sessions or children. */
export async function myRecord(searchParams: Promise<Record<string, string | string[] | undefined>>, path: string) {
  const user = await requireUser();
  if (isStaff(user)) redirect("/portal");
  const records = await myStudents(user);
  const wanted = Number((await searchParams).record) || 0;
  const record = records.find((r) => r.id === wanted) ?? records[0] ?? null;

  const switcher =
    records.length > 1 ? (
      <form action={path} className="flex items-center gap-2">
        <select name="record" defaultValue={record?.id} aria-label="Student and session" className="p-input !w-auto">
          {records.map((r) => (
            <option key={r.id} value={r.id}>
              {user.role === "PARENT" ? `${r.name} · ` : ""}
              {r.session.label}
            </option>
          ))}
        </select>
        <button className="p-btn-ghost">Show</button>
      </form>
    ) : null;

  const missing = (
    <Card>
      <Empty title="No student record is linked to your account yet" hint="Please contact the school office so they can connect your account." />
    </Card>
  );
  return { user, records, record, switcher, missing };
}
