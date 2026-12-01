import "server-only";
import { db } from "./db";

/** Next zero-padded number for admissions, enrollments, invoices or receipts. */
export async function nextNumber(schoolId: number, kind: "lastAdmissionNo" | "lastEnrollmentNo" | "lastInvoiceNo" | "lastReceiptNo") {
  const school = await db.school.update({ where: { id: schoolId }, data: { [kind]: { increment: 1 } } });
  const prefix = kind === "lastAdmissionNo" ? school.admissionPrefix : kind === "lastEnrollmentNo" ? school.enrollmentPrefix : "";
  return prefix + String(school[kind]).padStart(school.numberPadding, "0");
}
