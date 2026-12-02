export const site = {
  // The exact public-facing name. Use it wherever the school is named to visitors.
  name: "Everest Academy Centre (Victoria Group Canada)",
  short: "Everest Academy Centre",
  tagline: "Inspiring minds, nurturing skills, and building brighter futures together.",
  description:
    "Everest Academy Centre (Victoria Group Canada) is a Ministry-inspected Ontario private high school. High school programs for Grades 9–12 with Online and Classroom learning options.",
  phone: "+1-647-945-7162",
  phoneHref: "tel:+16479457162",
  email: "everest@victoriagroupcanada.ca",
  address: "600 Matheson Blvd W, Unit 5, Mississauga, Ontario, Canada, L5R 4C1",
  location: "Mississauga, Ontario, Canada",
  /**
   * The public website is informational only: visitors contact the school by phone or email.
   * Online payment stays off everywhere while this is false, whatever is saved under Payment settings.
   */
  features: { onlinePayments: false },
};

export const nav = [
  {
    label: "About",
    href: "/our-school",
    children: [
      { label: "Our School", href: "/our-school", note: "Mission, vision and how we teach" },
      { label: "Faculty & Staff", href: "/faculty-and-staff", note: "Meet the principal and teachers" },
      { label: "Alumni", href: "/alumni", note: "Where our graduates go next" },
    ],
  },
  {
    label: "Admissions",
    href: "/admissions",
    children: [
      { label: "High School Programs", href: "/admissions", note: "Grades 9–12, Online and Classroom" },
      { label: "Enrollment Options", href: "/enrollment-options", note: "Part-time, full-time, mature, international" },
      { label: "Tuition Fees", href: "/tuition-fees", note: "Annual tuition and payment options" },
    ],
  },
  {
    label: "Courses",
    href: "/courses",
    children: [
      { label: "All Courses", href: "/courses", note: "The full course catalogue" },
      { label: "Grade 9", href: "/courses#grade-9" },
      { label: "Grade 10", href: "/courses#grade-10" },
      { label: "Grade 11", href: "/courses#grade-11" },
      { label: "Grade 12", href: "/courses#grade-12" },
      { label: "ESL", href: "/courses#esl" },
    ],
  },
  { label: "Contact", href: "/contact" },
] as const;
