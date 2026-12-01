import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Private file storage for homework, submissions and study materials.
 * Files live outside the public web folder (UPLOAD_DIR) under random names and are only
 * ever sent through /api/files/…, which checks who is asking first.
 */

const ROOT = path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR ?? ".uploads");
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
export const MAX_UPLOAD_LABEL = "15 MB";

const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  txt: "text/plain",
  csv: "text/csv",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};
export const ACCEPT = Object.keys(TYPES).map((e) => `.${e}`).join(",");
export const ACCEPT_LABEL = "PDF, Word, PowerPoint, Excel, text or image";

export type StoredFile = { fileName: string; storedPath: string; mimeType: string; size: number };

/** Saves an uploaded file. Returns null when no file was chosen; throws a readable message when it is not allowed. */
/** Identity documents and transcripts: scans and photos only, and smaller, because two travel in one form. */
export const DOC_TYPES = ["pdf", "png", "jpg", "jpeg", "webp"];
export const DOC_ACCEPT = DOC_TYPES.map((e) => `.${e}`).join(",");
export const DOC_MAX_BYTES = 6 * 1024 * 1024;
export const DOC_LIMITS = { maxBytes: DOC_MAX_BYTES, maxLabel: "6 MB", types: DOC_TYPES, typesLabel: "PDF, JPG, PNG or WebP" };

export async function saveUpload(input: FormDataEntryValue | null, folder: "homework" | "submissions" | "materials" | "documents" | "blog", limits?: { maxBytes: number; maxLabel: string; types: string[]; typesLabel: string }): Promise<StoredFile | null> {
  if (!(input instanceof File) || input.size === 0) return null;
  if (input.size > (limits?.maxBytes ?? MAX_UPLOAD_BYTES)) throw new Error(`The file ${input.name.slice(-60)} is too large. The limit is ${limits?.maxLabel ?? MAX_UPLOAD_LABEL}.`);
  const ext = input.name.split(".").pop()?.toLowerCase() ?? "";
  const mimeType = limits && !limits.types.includes(ext) ? undefined : TYPES[ext];
  if (!mimeType) throw new Error(`That file type is not allowed. Upload a ${limits?.typesLabel ?? ACCEPT_LABEL} file.`);
  const storedPath = `${folder}/${randomBytes(16).toString("hex")}.${ext}`;
  await mkdir(path.join(/* turbopackIgnore: true */ ROOT, folder), { recursive: true });
  await writeFile(path.join(/* turbopackIgnore: true */ ROOT, storedPath), Buffer.from(await input.arrayBuffer()));
  // Keep the visible name tidy: no path parts, no control characters.
  const fileName = input.name.replace(/[\\/\u0000-\u001f]/g, "_").slice(-120);
  return { fileName, storedPath, mimeType, size: input.size };
}

function resolve(storedPath: string) {
  const full = path.resolve(/* turbopackIgnore: true */ ROOT, storedPath);
  if (!full.startsWith(ROOT + path.sep)) throw new Error("Invalid file path.");
  return full;
}

export const readStored = async (storedPath: string) => readFile(resolve(storedPath));

export async function removeStored(storedPath: string | null | undefined) {
  if (!storedPath) return;
  await unlink(resolve(storedPath)).catch(() => undefined);
}

export const fileSize = (bytes: number | null | undefined) => (!bytes ? "" : bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
