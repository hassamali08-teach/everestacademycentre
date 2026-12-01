// Converts extracted video stills into web images. Usage: node scripts/stills.mjs <dir>
import sharp from "sharp";

const dir = process.argv[2];
await sharp(`${dir}/s1.png`).resize({ width: 1600 }).webp({ quality: 78 }).toFile("public/images/library-study.webp");
await sharp(`${dir}/s2.png`).resize({ width: 1600 }).webp({ quality: 78 }).toFile("public/images/home-study.webp");
console.log("ok");
