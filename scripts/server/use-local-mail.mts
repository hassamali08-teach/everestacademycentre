/**
 * Points one school's Email settings at the mail program on the server itself (see setup-mail.sh).
 * No password is involved. Checks the connection before saving.
 *
 *   node --env-file=.env --conditions=react-server --import tsx scripts/server/use-local-mail.mts "<school name contains>" <from address> [reply-to]
 */
import nodemailer from "nodemailer";
import { db } from "../../src/lib/db";

const [match, fromEmail, replyTo] = process.argv.slice(2);
if (!match || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail ?? "")) {
  console.error('Usage: use-local-mail.mts "<school name contains>" <from address> [reply-to]');
  process.exit(1);
}
const school = await db.school.findFirstOrThrow({ where: { name: { contains: match } }, orderBy: { id: "asc" } });
await nodemailer.createTransport({ host: "127.0.0.1", port: 25, secure: false, ignoreTLS: true, connectionTimeout: 8000 }).verify();
const data = { enabled: true, host: "127.0.0.1", port: 25, secure: false, username: null, passwordEnc: null, passwordHint: null, fromName: school.name, fromEmail, replyTo: replyTo ?? null };
await db.emailSetting.upsert({ where: { schoolId: school.id }, create: { schoolId: school.id, ...data }, update: data });
console.log(`${school.name}: sending from ${fromEmail}${replyTo ? `, replies to ${replyTo}` : ""} through the server's own mail program.`);
await db.$disconnect();
