import sharp from "sharp"; import fs from "node:fs"; import path from "node:path";
const src = process.argv[2];
const d = JSON.parse(fs.readFileSync("src/content/courses.json", "utf8"));
for (const c of d.courses) {
  if (!c.image) continue;
  const f = path.join(src, c.image);
  if (!fs.existsSync(f)) { console.log("missing", c.image); c.image = null; continue; }
  await sharp(f).resize({ width: 640 }).webp({ quality: 80 }).toFile(`public/courses/${c.code}.webp`);
  c.image = `/courses/${c.code}.webp`;
}
fs.writeFileSync("src/content/courses.json", JSON.stringify(d, null, 1));
const people = { "2026/01/unnamed.jpg": "taylor-cavers", "2026/01/Illya-Faculty-picture.avif": "illia-chuiko", "2025/08/Jennifer_edited.avif": "jennifer-faubert" };
for (const [k, v] of Object.entries(people)) await sharp(path.join(src, k)).resize({ width: 480 }).webp({ quality: 82 }).toFile(`public/people/${v}.webp`);
const logo = path.join(src, "2025/08/3.-Everest-Academy-Text-Centre-Logo_Circle-1.png");
await sharp(logo).resize({ width: 512 }).png().toFile("public/brand/logo.png");
await sharp(logo).resize({ width: 64 }).png().toFile("src/app/icon.png");
console.log(await sharp(logo).metadata().then(m => [m.width, m.height]), await sharp(path.join(src, "2025/08/ENG4U.png")).metadata().then(m => [m.width, m.height]));
