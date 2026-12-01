/** The permissions a staff role can be given, grouped the way the roles screen shows them. Names match the old system. */
export const PERMISSION_GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: "Students",
    items: [
      ["view_students", "See students"],
      ["edit_students", "Edit students, logins and documents"],
      ["manage_admissions", "Review applications and admit students"],
      ["manage_promote", "Promote students to a new session"],
      ["manage_transfer_student", "Transfer students"],
      ["view_attendance", "See student attendance"],
      ["add_attendance", "Take student attendance"],
      ["view_student_leaves", "See student leave requests"],
      ["edit_student_leaves", "Approve student leave"],
    ],
  },
  {
    title: "Classes and teaching",
    items: [
      ["manage_classes", "Add classes and sections"],
      ["view_subjects", "See subjects"],
      ["add_subjects", "Add subjects"],
      ["edit_subjects", "Assign teachers to subjects"],
      ["view_timetable", "See the timetable"],
      ["add_timetable", "Add timetable slots"],
      ["delete_timetable", "Delete timetable slots"],
      ["view_homework", "See homework"],
      ["edit_homework", "Set and review homework"],
      ["view_study_materials", "See study materials"],
      ["edit_study_materials", "Add study materials"],
      ["view_live_classes", "See live classes"],
      ["add_live_classes", "Schedule live classes"],
      ["delete_live_classes", "Delete live classes"],
    ],
  },
  {
    title: "Exams, notices and events",
    items: [
      ["view_exams", "See exams and results"],
      ["add_exams", "Create exams"],
      ["edit_exams", "Add exam papers"],
      ["add_exam_results", "Enter marks"],
      ["edit_exam_results", "Publish results"],
      ["view_notices", "See notices"],
      ["add_notices", "Publish notices"],
      ["edit_notices", "Hide or show notices"],
      ["view_events", "See events"],
      ["add_events", "Add events"],
      ["delete_events", "Delete events"],
    ],
  },
  {
    title: "Accounts",
    items: [
      ["view_invoices", "See invoices and payments"],
      ["add_invoices", "Create invoices and record payments"],
      ["delete_invoices", "Cancel invoices"],
      ["view_expenses", "See expenses"],
      ["add_expenses", "Add expenses"],
      ["delete_expenses", "Delete expenses"],
    ],
  },
  {
    title: "Office",
    items: [
      ["view_inquiries", "See website inquiries"],
      ["edit_inquiries", "Update inquiries"],
      ["view_staff_attendance", "See staff attendance"],
      ["take_staff_attendance", "Take staff attendance"],
      ["view_staff_leaves", "See staff leave requests"],
      ["edit_staff_leaves", "Approve staff leave"],
    ],
  },
];

export const KNOWN_PERMISSIONS = new Set(PERMISSION_GROUPS.flatMap((g) => g.items.map(([name]) => name)));
