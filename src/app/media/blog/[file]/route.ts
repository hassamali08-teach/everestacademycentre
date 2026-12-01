import { readStored } from "@/lib/files";

const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

/** Public cover images for blog posts. Only files in the blog folder, with the random names the upload gives them, can be read. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match = /^[a-f0-9]{32}\.(png|jpe?g|webp)$/.exec(file);
  if (!match) return new Response("Not found.", { status: 404 });
  try {
    const body = await readStored(`blog/${file}`);
    return new Response(new Uint8Array(body), { headers: { "Content-Type": TYPES[match[1]], "Content-Length": String(body.length), "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return new Response("Not found.", { status: 404 });
  }
}
