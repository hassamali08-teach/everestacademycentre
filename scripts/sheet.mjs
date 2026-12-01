import sharp from "sharp"; import fs from "node:fs";
const fs_ = fs.readdirSync(process.argv[2]).filter(f => f.endsWith(".jpg")); const W = 380, H = 250, cols = 4;
const comps = []; let i = 0;
for (const f of fs_) { try { const b = await sharp(process.argv[2]+"/"+f).resize(W, H, { fit: "cover" }).composite([{ input: Buffer.from(`<svg width="${W}" height="30"><rect width="${W}" height="30" fill="black"/><text x="6" y="21" font-size="18" fill="white" font-family="Arial">${i} ${f.replace(".jpg","")}</text></svg>`), top: 0, left: 0 }]).jpeg().toBuffer(); comps.push({ input: b, left: (i % cols) * W, top: Math.floor(i / cols) * H }); i++; } catch (e) { console.log("bad", f); } }
await sharp({ create: { width: cols * W, height: Math.ceil(i / cols) * H, channels: 3, background: "#fff" } }).composite(comps).jpeg({ quality: 70 }).toFile(process.argv[2]+"/sheet.jpeg");
