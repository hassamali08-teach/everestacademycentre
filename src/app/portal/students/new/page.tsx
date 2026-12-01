import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageTitle } from "@/components/portal/kit";
import { StudentForm } from "@/components/portal/student-form";
import { requireStaff } from "@/lib/auth";
import { classOptions } from "@/lib/options";
import { workContext } from "@/lib/school";
import { saveStudent } from "../../actions";

export const metadata = { title: "Admit student" };

export default async function NewStudent() {
  const user = await requireStaff("manage_admissions");
  const { schoolId, session } = await workContext(user);
  return (
    <>
      <Link href="/portal/students" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-navy-900">
        <ArrowLeft className="size-4" /> Students
      </Link>
      <PageTitle title="Admit a student" sub={`The student will be added to ${session?.label ?? "the current session"} with new admission and enrollment numbers.`} />
      <StudentForm action={saveStudent} classes={await classOptions(schoolId)} />
    </>
  );
}
