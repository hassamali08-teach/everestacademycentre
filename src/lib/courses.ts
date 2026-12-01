import data from "@/content/courses.json";

type Raw = (typeof data.courses)[number];

export type Course = {
  id: number;
  slug: string;
  code: string;
  title: string;
  grade: string;
  gradeKey: string;
  level: number | null;
  price: number;
  description: string[];
  courseType: string;
  discipline: string;
  prerequisite: string | null;
  hue: number;
  image: string;
};

const TYPE_BY_SUFFIX: Record<string, string> = {
  U: "University Preparation",
  C: "College Preparation",
  M: "University/College Preparation",
  O: "Open",
  D: "Academic",
  W: "De-streamed",
};

const DISCIPLINE: Record<string, { name: string; hue: number }> = {
  A: { name: "The Arts", hue: 330 },
  B: { name: "Business Studies", hue: 28 },
  C: { name: "Canadian and World Studies", hue: 150 },
  E: { name: "English", hue: 212 },
  F: { name: "French as a Second Language", hue: 262 },
  G: { name: "Guidance and Career Education", hue: 180 },
  H: { name: "Social Sciences and Humanities", hue: 350 },
  I: { name: "Computer Studies", hue: 232 },
  L: { name: "International Languages", hue: 12 },
  M: { name: "Mathematics", hue: 200 },
  O: { name: "English", hue: 212 },
  P: { name: "Health and Physical Education", hue: 96 },
  S: { name: "Science", hue: 168 },
  T: { name: "Technological Education", hue: 42 },
};

function normalise(c: Raw): Course {
  const isEsl = c.grade === "ESL";
  const d = isEsl ? { name: "English as a Second Language", hue: 190 } : (DISCIPLINE[c.code[0]] ?? { name: "General", hue: 212 });
  const raw = c as Raw & { courseType?: string; prerequisite?: string };
  return {
    id: c.id,
    slug: c.slug,
    code: c.code,
    title: isEsl && c.level ? `English as a Second Language, Level ${c.level}` : c.title,
    grade: c.grade,
    gradeKey: isEsl ? "esl" : c.grade.replace("Grade ", ""),
    level: c.level,
    price: c.price,
    description: c.description,
    courseType: raw.courseType ?? TYPE_BY_SUFFIX[c.code.slice(-1)] ?? "Open",
    discipline: d.name,
    prerequisite: raw.prerequisite && !/^none\.?$/i.test(raw.prerequisite) ? raw.prerequisite : null,
    hue: d.hue,
    image: c.image ?? "/images/reading.webp",
  };
}

export const courses: Course[] = data.courses.map(normalise);
export const fees = data.fees;

export const grades = [
  { key: "9", label: "Grade 9", blurb: "Build the foundation with de-streamed and open courses." },
  { key: "10", label: "Grade 10", blurb: "Academic courses that set up your senior pathway." },
  { key: "11", label: "Grade 11", blurb: "University and college preparation begins here." },
  { key: "12", label: "Grade 12", blurb: "The credits universities look at first." },
  { key: "esl", label: "ESL", blurb: "Four levels of English for international learners." },
] as const;

export const getCourse = (slug: string) => courses.find((c) => c.slug === slug);
export const byGrade = (key: string) => courses.filter((c) => c.gradeKey === key);

export const featuredCodes = ["ENG4U", "MHF4U", "MCV4U", "SPH4U", "SCH4U", "SBI4U", "ENG3U", "MCR3U"];
export const featured = featuredCodes.map((code) => courses.find((c) => c.code === code)!).filter(Boolean);

export const money = (n: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n);
