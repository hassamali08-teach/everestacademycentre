import "server-only";
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";

/**
 * Encrypts settings such as payment keys before they go into the database, so a copy of the
 * database (a backup, for example) does not contain usable keys on its own.
 *
 * The encryption key comes from SETTINGS_KEY, or from SESSION_SECRET when that is not set.
 * If that value is ever changed, saved keys can no longer be read and must be entered again.
 */

let cached: Buffer | null = null;
function key() {
  if (cached) return cached;
  const secret = process.env.SETTINGS_KEY ?? process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SETTINGS_KEY or SESSION_SECRET must be set to store payment keys.");
  cached = scryptSync(secret, "everest-settings-v1", 32);
  return cached;
}

export function encrypt(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), body.toString("base64")].join(":");
}

/** Returns the original value, or null when it cannot be read (wrong key, or tampered with). */
export function decrypt(stored: string | null | undefined) {
  if (!stored) return null;
  const [version, iv, tag, body] = stored.split(":");
  if (version !== "v1" || !iv || !tag || !body) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(body, "base64")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/** Last four characters, for showing which key is saved without revealing it. */
export const hint = (value: string) => `…${value.slice(-4)}`;
