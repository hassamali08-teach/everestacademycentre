import type { CurrentUser } from "./auth";

export type NavItem = { href: string; label: string; icon: string; group: string };

const STAFF_NAV: (NavItem & { permission?: string; adminOnly?: boolean; teaching?: boolean })[] = [
  { href: "/portal", label: "Dashboard", icon: "LayoutDashboard", group: "Overview" },
  { href: "/portal/admissions", label: "Admissions", icon: "ClipboardCheck", group: "Students", permission: "manage_admissions" },
  { href: "/portal/students", label: "Students", icon: "GraduationCap", group: "Students", permission: "view_students" },
  { href: "/portal/attendance", label: "Attendance", icon: "CalendarCheck", group: "Students", permission: "view_attendance" },
  { href: "/portal/classes", label: "Classes & subjects", icon: "Library", group: "Academic", permission: "view_subjects" },
  { href: "/portal/timetable", label: "Timetable", icon: "CalendarClock", group: "Academic", permission: "view_timetable" },
  { href: "/portal/homework", label: "Homework", icon: "NotebookPen", group: "Teaching", teaching: true },
  { href: "/portal/materials", label: "Study materials", icon: "FolderOpen", group: "Teaching", teaching: true },
  { href: "/portal/exams", label: "Exams & results", icon: "FileCheck2", group: "Academic", permission: "view_exams" },
  { href: "/portal/notices", label: "Notices", icon: "Megaphone", group: "Academic", permission: "view_notices" },
  { href: "/portal/invoices", label: "Fees & invoices", icon: "Receipt", group: "Accounts", permission: "view_invoices" },
  { href: "/portal/settings/payments", label: "Payment settings", icon: "CreditCard", group: "Accounts", adminOnly: true },
  { href: "/portal/inquiries", label: "Inquiries", icon: "Inbox", group: "Office", permission: "view_inquiries" },
  { href: "/portal/staff", label: "Staff", icon: "Users", group: "Office", adminOnly: true },
  { href: "/portal/users", label: "Accounts & roles", icon: "KeyRound", group: "Office", adminOnly: true },
];

const STUDENT_NAV: NavItem[] = [
  { href: "/portal", label: "Dashboard", icon: "LayoutDashboard", group: "My school" },
  { href: "/portal/my/courses", label: "My courses", icon: "Library", group: "My school" },
  { href: "/portal/my/homework", label: "Homework", icon: "NotebookPen", group: "My school" },
  { href: "/portal/my/materials", label: "Study materials", icon: "FolderOpen", group: "My school" },
  { href: "/portal/my/timetable", label: "Timetable", icon: "CalendarClock", group: "My school" },
  { href: "/portal/my/attendance", label: "Attendance", icon: "CalendarCheck", group: "My school" },
  { href: "/portal/my/results", label: "Results", icon: "FileCheck2", group: "My school" },
  { href: "/portal/my/invoices", label: "Fees & invoices", icon: "Receipt", group: "My school" },
  { href: "/portal/my/notices", label: "Notices", icon: "Megaphone", group: "My school" },
];

export function navFor(user: CurrentUser): NavItem[] {
  if (user.role === "STUDENT" || user.role === "PARENT") {
    return STUDENT_NAV.map((n) => (user.role === "PARENT" && n.href === "/portal/my/courses" ? { ...n, label: "Courses" } : n));
  }
  const admin = user.role === "SUPER_ADMIN" || user.role === "ADMIN";
  return STAFF_NAV.filter((n) => {
    if (admin) return true;
    if (n.adminOnly) return false;
    // Homework and materials: every teacher, plus office staff whose role allows it.
    if (n.teaching) return user.role === "TEACHER" || user.permissions.includes("view_homework") || user.permissions.includes("view_study_materials");
    if (!n.permission) return true;
    if (user.role === "ACCOUNTANT") return /invoices|students/.test(n.permission);
    return user.permissions.includes(n.permission);
  }).map(({ href, label, icon, group }) => ({ href, label, icon, group }));
}

export const roleLabel: Record<CurrentUser["role"], string> = {
  SUPER_ADMIN: "Super admin",
  ADMIN: "School admin",
  STAFF: "Staff",
  TEACHER: "Teacher",
  ACCOUNTANT: "Accountant",
  STUDENT: "Student",
  PARENT: "Parent",
};
