import "server-only";
import { db } from "./db";
import { later, mailSettings, sendMail, siteUrl } from "./mail";

/** The notifications the system sends. Each one is queued to run after the current request finishes. */

const money = (n: unknown) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(Number(n));
const day = (d: Date | null | undefined) => (d ? new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(d) : "");
const firstName = (name: string) => name.trim().split(/\s+/)[0];

/** Email addresses for a student: their own, plus the linked parent account if there is one. */
async function familyEmails(studentId: number) {
  const s = await db.student.findUnique({ where: { id: studentId }, include: { user: true, parent: true } });
  return [...new Set([s?.email, s?.user?.email, s?.parent?.email].filter((e): e is string => !!e).map((e) => e.toLowerCase()))];
}

export function notifyApplicationReceived(studentId: number) {
  later(async () => {
    const s = await db.student.findUnique({ where: { id: studentId }, include: { school: true, section: { include: { schoolClass: true } }, subjects: { include: { subject: true } } } });
    if (!s) return;
    const courses = s.subjects.map((x) => x.subject.code ?? x.subject.label).join(", ");
    await sendMail({
      schoolId: s.schoolId,
      to: s.email,
      kind: "application-received",
      subject: `We received your application to ${s.school.name}`,
      message: {
        heading: `Thank you, ${firstName(s.name)}. Your application is in.`,
        lines: ["Our admissions office will review it and email you the next steps, including the documents we need and how to pay.", "You do not need to do anything else right now."],
        details: [["Student", s.name], ...(s.section ? ([["Class", `${s.section.schoolClass.label} (${s.section.label})`]] as [string, string][]) : []), ...(courses ? ([["Courses", courses]] as [string, string][]) : [])],
      },
    });
    const office = (await mailSettings(s.schoolId))?.officeEmail;
    if (office) {
      await sendMail({
        schoolId: s.schoolId,
        to: office,
        kind: "application-office",
        subject: `New application: ${s.name}`,
        message: { heading: "A new application is waiting", lines: [`${s.name} applied online${s.section ? ` for ${s.section.schoolClass.label} (${s.section.label})` : ""}.`], details: [["Email", s.email ?? "not given"], ["Phone", s.phone ?? "not given"], ...(courses ? ([["Courses", courses]] as [string, string][]) : [])], button: { label: "Review in the portal", url: `${siteUrl()}/portal/admissions` } },
      });
    }
  });
}

/** A course bought from its page on the website: invoice with pay link to the buyer, a copy to the office. */
export function notifyCourseOrder(invoiceId: number) {
  later(async () => {
    const inv = await db.invoice.findUnique({ where: { id: invoiceId }, include: { student: { include: { school: true } } } });
    if (!inv) return;
    const s = inv.student;
    await sendMail({
      schoolId: s.schoolId,
      to: s.email,
      kind: "course-order",
      subject: `Your order for ${inv.label}`,
      message: {
        heading: `Thank you, ${firstName(s.name)}. Your order is in.`,
        lines: ["If you have not paid yet, you can do it any time with the button below.", "Our admissions office will review your order and email you your course access and the documents we still need."],
        details: [["Course", inv.label], ["Invoice", inv.number], ["Amount", `${money(inv.amount)} CAD`]],
        button: inv.payToken ? { label: "View and pay invoice", url: `${siteUrl()}/pay/${inv.payToken}` } : undefined,
      },
    });
    const office = (await mailSettings(s.schoolId))?.officeEmail;
    if (office) {
      await sendMail({ schoolId: s.schoolId, to: office, kind: "course-order", subject: `New course order: ${s.name}, ${inv.label}`, message: { heading: "A course was ordered on the website", lines: [`${s.name} ordered ${inv.label}. The order is waiting in Admissions.`], details: [["Email", s.email ?? "not given"], ["Phone", s.phone ?? "not given"], ["Invoice", `${inv.number}, ${money(inv.amount)} CAD`]], button: { label: "Review in the portal", url: `${siteUrl()}/portal/admissions` } } });
    }
  });
}

export function notifyInquiryReceived(inquiryId: number) {
  later(async () => {
    const q = await db.inquiry.findUnique({ where: { id: inquiryId } });
    const office = q ? (await mailSettings(q.schoolId))?.officeEmail : null;
    if (!q || !office) return;
    await sendMail({ schoolId: q.schoolId, to: office, kind: "inquiry-office", subject: `Website message from ${q.name}`, message: { heading: `${q.name} sent a message`, lines: [q.message.slice(0, 1500)], details: [["Email", q.email], ["Phone", q.phone ?? "not given"], ["Topic", q.topic ?? "not given"]], button: { label: "Open inquiries", url: `${siteUrl()}/portal/inquiries` } } });
  });
}

export function notifyInvoiceIssued(invoiceId: number) {
  later(async () => {
    const inv = await db.invoice.findUnique({ where: { id: invoiceId }, include: { student: { include: { school: true } } } });
    if (!inv) return;
    const due = Number(inv.amount) - Number(inv.discount);
    const link = inv.payToken ? `${siteUrl()}/pay/${inv.payToken}` : `${siteUrl()}/portal/my/invoices`;
    for (const to of await familyEmails(inv.studentId)) {
      await sendMail({
        schoolId: inv.student.schoolId,
        to,
        kind: "invoice-issued",
        subject: `Invoice ${inv.number} from ${inv.student.school.name}: ${money(due)}`,
        message: { heading: `New invoice for ${inv.student.name}`, lines: [`${inv.student.school.name} has issued an invoice. You can view it with the button below. To pay, please contact the school office.`], details: [["Invoice", inv.number], ["For", inv.label], ["Amount", `${money(due)} CAD`], ...(inv.dueDate ? ([["Due", day(inv.dueDate)]] as [string, string][]) : [])], button: { label: "View invoice", url: link } },
      });
    }
  });
}

export function notifyPaymentReceived(paymentId: number) {
  later(async () => {
    const p = await db.payment.findUnique({ where: { id: paymentId }, include: { invoice: { include: { payments: true } }, student: { include: { school: true } } } });
    if (!p) return;
    const left = Math.max(0, Number(p.invoice.amount) - Number(p.invoice.discount) - p.invoice.payments.reduce((t, x) => t + Number(x.amount), 0));
    for (const to of await familyEmails(p.studentId)) {
      await sendMail({
        schoolId: p.student.schoolId,
        to,
        kind: "payment-receipt",
        subject: `Receipt ${p.receiptNumber}: ${money(p.amount)} received`,
        message: { heading: "Payment received. Thank you.", lines: [`${p.student.school.name} has recorded your payment for ${p.student.name}.`], details: [["Receipt", p.receiptNumber], ["Invoice", `${p.invoice.number} (${p.invoice.label})`], ["Paid", `${money(p.amount)} CAD by ${p.method}`], ["Date", day(p.paidAt)], ["Still due on this invoice", `${money(left)} CAD`]], footnote: "Keep this email as your receipt." },
      });
    }
  });
}

export function notifyHomeworkSet(homeworkId: number) {
  later(async () => {
    const hw = await db.homework.findUnique({ where: { id: homeworkId }, include: { subject: { include: { schoolClass: true, students: { include: { student: true } } } } } });
    if (!hw) return;
    const students = hw.subject.students.map((x) => x.student).filter((s) => s.status === "ACTIVE");
    const sent = new Set<string>();
    for (const s of students) {
      for (const to of await familyEmails(s.id)) {
        if (sent.has(to)) continue;
        sent.add(to);
        await sendMail({
          schoolId: hw.subject.schoolClass.schoolId,
          to,
          kind: "homework-set",
          subject: `New homework in ${hw.subject.code ?? hw.subject.label}: ${hw.title}`,
          message: { heading: hw.title, lines: [`Your teacher set new homework for ${hw.subject.code ? `${hw.subject.code} ${hw.subject.label}` : hw.subject.label}.`, ...(hw.description ? [hw.description.slice(0, 600)] : [])], details: hw.dueDate ? [["Due", day(hw.dueDate)]] : [], button: { label: "Open homework", url: `${siteUrl()}/portal/my/homework/${hw.id}` } },
        });
      }
    }
  });
}

export function notifyHomeworkMarked(submissionId: number) {
  later(async () => {
    const sub = await db.homeworkSubmission.findUnique({ where: { id: submissionId }, include: { homework: { include: { subject: { include: { schoolClass: true } } } }, student: true } });
    if (!sub) return;
    for (const to of await familyEmails(sub.studentId)) {
      await sendMail({
        schoolId: sub.homework.subject.schoolClass.schoolId,
        to,
        kind: "homework-marked",
        subject: `Your homework was reviewed: ${sub.homework.title}`,
        message: { heading: "Your teacher reviewed your homework", lines: [`${sub.homework.title} (${sub.homework.subject.code ?? sub.homework.subject.label})`, ...(sub.feedback ? [sub.feedback.slice(0, 800)] : [])], details: sub.mark ? [["Mark", sub.mark]] : [], button: { label: "See feedback", url: `${siteUrl()}/portal/my/homework/${sub.homeworkId}` } },
      });
    }
  });
}

/** School whose mail account should send account emails (password reset) for this user. */
export async function schoolForUser(userId: string) {
  const u = await db.user.findUnique({ where: { id: userId }, include: { staff: { take: 1 }, students: { take: 1 }, children: { take: 1 } } });
  const own = u?.staff[0]?.schoolId ?? u?.students[0]?.schoolId ?? u?.children[0]?.schoolId;
  if (own && (await mailSettings(own))) return own;
  const any = await db.emailSetting.findFirst({ where: { enabled: true }, orderBy: { schoolId: "asc" } });
  return any?.schoolId ?? own ?? (await db.school.findFirst({ orderBy: { id: "asc" } }))?.id ?? 1;
}
