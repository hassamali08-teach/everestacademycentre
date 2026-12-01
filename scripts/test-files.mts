/**
 * Checks private file storage and prepares two test materials for the download permission check:
 * one on a subject the demo student takes, one on a subject they do not take.
 *
 *   node --conditions=react-server --import tsx scripts/test-files.mts          create
 *   node --conditions=react-server --import tsx scripts/test-files.mts --clean  remove them again
 */
import { PrismaClient } from "@prisma/client";
import { readStored, removeStored, saveUpload } from "../src/lib/files";

const db = new PrismaClient();
const TAG = "[upload test]";
let failed = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failed++;
};
const rejects = async (fn: () => Promise<unknown>) => fn().then(() => false, () => true);

if (process.argv.includes("--clean")) {
  const old = await db.studyMaterial.findMany({ where: { title: { startsWith: TAG } } });
  for (const m of old) await removeStored(m.storedPath);
  const n = await db.studyMaterial.deleteMany({ where: { title: { startsWith: TAG } } });
  console.log(`removed ${n.count} test material(s)`);
} else {
  const body = "Unit 3 formula sheet\nsin^2 x + cos^2 x = 1\n";
  const saved = await saveUpload(new File([body], "formula sheet.txt", { type: "text/plain" }), "materials");
  check("a text file is stored under a random name", !!saved && /^materials\/[a-f0-9]{32}\.txt$/.test(saved.storedPath) && saved.fileName === "formula sheet.txt");
  check("the stored file reads back unchanged", !!saved && (await readStored(saved.storedPath)).toString() === body);
  check("no file chosen gives null, not an error", (await saveUpload(new File([], "empty.pdf"), "materials")) === null && (await saveUpload(null, "materials")) === null);
  check("an executable is refused", await rejects(() => saveUpload(new File(["x"], "virus.exe"), "materials")));
  check("an HTML file is refused", await rejects(() => saveUpload(new File(["<script>"], "page.html"), "materials")));
  check("a 16 MB file is refused", await rejects(() => saveUpload(new File([new Uint8Array(16 * 1024 * 1024)], "big.pdf"), "materials")));
  check("a path outside the upload folder cannot be read", await rejects(() => readStored("../.env")));

  const student = await db.student.findFirstOrThrow({ where: { name: { in: ["Demo Student", "Dev Student"] } }, include: { subjects: true } });
  const taken = student.subjects[0].subjectId;
  const other = await db.subject.findFirstOrThrow({ where: { schoolClass: { schoolId: student.schoolId }, id: { notIn: student.subjects.map((s) => s.subjectId) } } });
  const second = await saveUpload(new File(["not for the demo student"], "other.txt"), "materials");
  const a = await db.studyMaterial.create({ data: { subjectId: taken, title: `${TAG} formula sheet`, ...saved! } });
  const b = await db.studyMaterial.create({ data: { subjectId: other.id, title: `${TAG} other subject`, ...second! } });
  console.log(JSON.stringify({ enrolledMaterial: a.id, otherMaterial: b.id }));
}
await db.$disconnect();
process.exitCode = failed ? 1 : 0;
