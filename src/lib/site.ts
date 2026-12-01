export const site = {
  name: "Everest Academy Centre",
  short: "Everest Academy",
  tagline: "Inspiring minds, nurturing skills, and building brighter futures together.",
  description:
    "Everest Academy Centre is a Ministry-inspected Ontario private online high school. Earn OSSD credits for Grades 9–12 at your own pace, guided by certified teachers.",
  phone: "+1 647-507-1083",
  phoneHref: "tel:+16475071083",
  email: "everestacademycentre@gmail.com",
  location: "Mississauga, Ontario, Canada",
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
      { label: "Admissions", href: "/admissions", note: "Why Everest and how it works" },
      { label: "Enrollment Options", href: "/enrollment-options", note: "Part-time, full-time, mature, international" },
      { label: "FAQ", href: "/faq", note: "Answers to common questions" },
    ],
  },
  {
    label: "Courses",
    href: "/courses",
    children: [
      { label: "All Courses", href: "/courses", note: "Browse the full OSSD catalogue" },
      { label: "Grade 9", href: "/courses?grade=9" },
      { label: "Grade 10", href: "/courses?grade=10" },
      { label: "Grade 11", href: "/courses?grade=11" },
      { label: "Grade 12", href: "/courses?grade=12" },
      { label: "ESL", href: "/courses?grade=esl" },
    ],
  },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
] as const;
