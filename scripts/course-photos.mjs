// Crops the photo area out of each course poster from the old site and saves it as a course image.
import sharp from "sharp"; import fs from "node:fs"; import path from "node:path";
const src = process.argv[2];
const raw = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
const d = JSON.parse(fs.readFileSync("src/content/courses.json", "utf8"));
fs.mkdirSync("public/courses", { recursive: true });
const byId = Object.fromEntries(raw.map((p) => [p.id, p.images?.[0]?.src?.split("/uploads/")[1]]));
const tiles = [];
for (const c of d.courses) {
  const f = path.join(src, byId[c.id] ?? "");
  if (!byId[c.id] || !fs.existsSync(f)) { console.log("missing", c.code); c.image = null; continue; }
  const m = await sharp(f).metadata();
  const box = { left: Math.round(m.width * 0.03), top: Math.round(m.height * 0.022), width: Math.round(m.width * 0.94), height: Math.round(m.height * 0.6) };
  await sharp(f).extract(box).resize({ width: 960 }).webp({ quality: 78 }).toFile(`public/courses/${c.code}.webp`);
  c.image = `/courses/${c.code}.webp`;
  tiles.push({ code: c.code, buf: await sharp(`public/courses/${c.code}.webp`).resize(190, 120, { fit: "cover" }).jpeg().toBuffer() });
}
fs.writeFileSync("src/content/courses.json", JSON.stringify(d, null, 1));
const cols = 8;
await sharp({ create: { width: cols * 190, height: Math.ceil(tiles.length / cols) * 120, channels: 3, background: "#fff" } })
  .composite(tiles.map((t, i) => ({ input: t.buf, left: (i % cols) * 190, top: Math.floor(i / cols) * 120 }))).jpeg({ quality: 70 }).toFile(process.argv[4]);
console.log(tiles.length);
