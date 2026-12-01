import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ActionForm } from "@/components/portal/form";
import { Card, PageTitle } from "@/components/portal/kit";
import { Submit } from "@/components/portal/submit";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { workContext } from "@/lib/school";
import { createInvoice } from "../../actions";

export const metadata = { title: "New invoice" };

export default async function NewInvoice({ searchParams }: PageProps<"/portal/invoices/new">) {
  const user = await requireStaff("add_invoices");
  const { schoolId, sessionId } = await workContext(user);
  const preset = Number((await searchParams).student) || 0;
  const [students, feeTypes] = await Promise.all([
    db.student.findMany({ where: { schoolId, OR: [{ sessionId, status: { in: ["ACTIVE", "PENDING"] } }, { id: preset }] }, orderBy: { name: "asc" }, select: { id: true, name: true, enrollmentNumber: true } }),
    db.feeType.findMany({ where: { schoolId }, orderBy: { label: "asc" } }),
  ]);

  return (
    <>
      <Link href="/portal/invoices" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-navy-900">
        <ArrowLeft className="size-4" /> Invoices
      </Link>
      <PageTitle title="New invoice" />
      <Card className="max-w-2xl">
        <ActionForm action={createInvoice} className="grid gap-4 p-6 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="p-label">Student</span>
            <select name="studentId" required defaultValue={preset || ""} className="p-input">
              <option value="" disabled>
                Choose a student
              </option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.enrollmentNumber ? `(${s.enrollmentNumber})` : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="p-label">What is it for?</span>
            <input name="label" required list="fee-types" placeholder="e.g. MHF4U course fee" className="p-input" />
            <datalist id="fee-types">
              {feeTypes.map((f) => (
                <option key={f.id} value={f.label} />
              ))}
            </datalist>
          </label>
          <label className="block">
            <span className="p-label">Amount (CAD)</span>
            <input name="amount" type="number" min="0.01" step="0.01" required className="p-input" />
          </label>
          <label className="block">
            <span className="p-label">Discount (CAD)</span>
            <input name="discount" type="number" min="0" step="0.01" defaultValue="0" className="p-input" />
          </label>
          <label className="block">
            <span className="p-label">Due date</span>
            <input name="dueDate" type="date" className="p-input" />
          </label>
          <label className="block sm:col-span-2">
            <span className="p-label">Note on the invoice</span>
            <textarea name="description" rows={2} className="p-input" />
          </label>
          <div className="sm:col-span-2">
            <Submit>Create invoice</Submit>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
