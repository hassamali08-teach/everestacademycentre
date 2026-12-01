import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";

export const hashPassword = (plain: string) => bcrypt.hash(plain, 12);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

const ITOA64 = "./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

function encode64(input: Buffer, count: number) {
  let out = "";
  let i = 0;
  do {
    let value = input[i++];
    out += ITOA64[value & 0x3f];
    if (i < count) value |= input[i] << 8;
    out += ITOA64[(value >> 6) & 0x3f];
    if (i++ >= count) break;
    if (i < count) value |= input[i] << 16;
    out += ITOA64[(value >> 12) & 0x3f];
    if (i++ >= count) break;
    out += ITOA64[(value >> 18) & 0x3f];
  } while (i < count);
  return out;
}

/** Older WordPress hashes ("$P$…"): salted MD5 repeated many times. */
function verifyPhpass(plain: string, stored: string) {
  const rounds = 1 << ITOA64.indexOf(stored[3]);
  const salt = stored.slice(4, 12);
  let hash = createHash("md5").update(salt + plain).digest();
  for (let i = 0; i < rounds; i++) hash = createHash("md5").update(Buffer.concat([hash, Buffer.from(plain)])).digest();
  const a = Buffer.from(stored.slice(0, 12) + encode64(hash, 16));
  const b = Buffer.from(stored);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Checks a password against a hash imported from WordPress, so existing staff can sign in
 * with the password they already have. On success the caller re-hashes with bcrypt.
 */
export async function verifyLegacyPassword(plain: string, stored: string) {
  if (stored.startsWith("$wp$")) {
    // WordPress 6.8+: bcrypt over base64(HMAC-SHA384(password, "wp-sha384")).
    const pre = createHmac("sha384", "wp-sha384").update(plain.trim()).digest("base64");
    return bcrypt.compare(pre, stored.slice(3));
  }
  if (stored.startsWith("$P$") || stored.startsWith("$H$")) return verifyPhpass(plain, stored);
  if (stored.startsWith("$2")) return bcrypt.compare(plain, stored);
  return false;
}
