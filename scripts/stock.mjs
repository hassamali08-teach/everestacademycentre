import sharp from "sharp";
const src = process.argv[2];
const map = { "2149211067": "study-group", "2149647046": "students-library", "2147844658": "student-focus", "2148586647": "friends", "2148505279": "graduates", "2147845843": "reading", "2147844944": "student-desk", "7530": "tutor" };
for (const [k, v] of Object.entries(map)) await sharp(`${src}/${k}.jpg`).resize({ width: 1800, withoutEnlargement: true }).webp({ quality: 78 }).toFile(`public/images/${v}.webp`);
