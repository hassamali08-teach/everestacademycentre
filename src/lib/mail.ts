import "server-only";
import nodemailer from "nodemailer";
import { after } from "next/server";
import { db } from "./db";
import { decrypt } from "./secrets";

/**
 * Outgoing email. Each school connects its own mail account (SMTP) under Settings → Email in the
 * portal. Until that is done nothing is sent: every attempt is written to the EmailLog as "skipped",
 * so the office can see what would have gone out. Sending never throws; a failure is logged instead,
 * so a mail problem can never break admissions, invoices or homework.
 */

export type MailSettings = { host: string; port: number; secure: boolean; username: string | null; password: string | null; fromName: string; fromEmail: string; replyTo: string | null; officeEmail: string | null };

export async function mailSettings(schoolId: number): Promise<MailSettings | null> {
  const s = await db.emailSetting.findUnique({ where: { schoolId }, include: { school: true } });
  if (!s?.enabled || !s.host || !s.fromEmail) return null;
  return { host: s.host, port: s.port, secure: s.secure, username: s.username, password: decrypt(s.passwordEnc), fromName: s.fromName || s.school.name, fromEmail: s.fromEmail, replyTo: s.replyTo, officeEmail: s.officeEmail };
}

export function transport(s: Pick<MailSettings, "host" | "port" | "secure" | "username" | "password">) {
  return nodemailer.createTransport({
    host: s.host,
    port: s.port,
    secure: s.secure,
    auth: s.username ? { user: s.username, pass: s.password ?? "" } : undefined,
    // The server's own mail program (same machine): nothing travels over a network, and its certificate is self-signed.
    ignoreTLS: ["127.0.0.1", "localhost", "::1"].includes(s.host.trim().toLowerCase()),
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

const esc = (v: string) => v.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export type Message = { heading: string; lines: string[]; button?: { label: string; url: string }; details?: [string, string][]; footnote?: string };

/** Simple branded layout that works in every mail app, plus a plain-text version. */
export function render(school: string, m: Message) {
  const rows = (m.details ?? []).map(([k, v]) => `<tr><td style="padding:6px 0;color:#5b6b82;font-size:14px">${esc(k)}</td><td style="padding:6px 0;text-align:right;font-weight:600;color:#0b1e3b;font-size:14px">${esc(v)}</td></tr>`).join("");
  const html = `<!doctype html><html><body style="margin:0;background:#f4f0e8;font-family:Arial,Helvetica,sans-serif;color:#0f1b2d">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f0e8;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #dfe6ef">
<tr><td style="background:#0b1e3b;padding:22px 32px;color:#ffffff;font-size:17px;font-weight:700">${esc(school)}</td></tr>
<tr><td style="padding:32px">
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;color:#0b1e3b">${esc(m.heading)}</h1>
${m.lines.map((l) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#33415a">${esc(l)}</p>`).join("")}
${rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 18px;border-top:1px solid #dfe6ef;border-bottom:1px solid #dfe6ef">${rows}</table>` : ""}
${m.button ? `<p style="margin:22px 0 6px"><a href="${esc(m.button.url)}" style="display:inline-block;background:#0b1e3b;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:13px 26px;border-radius:999px">${esc(m.button.label)}</a></p><p style="margin:10px 0 0;font-size:12px;color:#5b6b82;word-break:break-all">${esc(m.button.url)}</p>` : ""}
${m.footnote ? `<p style="margin:22px 0 0;font-size:13px;line-height:1.5;color:#5b6b82">${esc(m.footnote)}</p>` : ""}
</td></tr>
<tr><td style="padding:18px 32px;background:#fbfaf7;border-top:1px solid #dfe6ef;font-size:12px;color:#5b6b82">This message was sent by ${esc(school)}.</td></tr>
</table></td></tr></table></body></html>`;
  const text = [m.heading, "", ...m.lines, "", ...(m.details ?? []).map(([k, v]) => `${k}: ${v}`), ...(m.button ? ["", `${m.button.label}: ${m.button.url}`] : []), ...(m.footnote ? ["", m.footnote] : [])].join("\n");
  return { html, text };
}

/** Sends one email and records the outcome. Returns "sent", "failed" or "skipped" (email not set up). */
export async function sendMail(input: { schoolId: number; to: string | null | undefined; subject: string; kind: string; message: Message }) {
  const to = input.to?.trim().toLowerCase();
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return "skipped" as const;
  let status: "sent" | "failed" | "skipped" = "skipped";
  let error: string | null = null;
  try {
    const settings = await mailSettings(input.schoolId);
    if (settings) {
      const school = (await db.school.findUnique({ where: { id: input.schoolId }, select: { name: true } }))?.name ?? settings.fromName;
      const { html, text } = render(school, input.message);
      await transport(settings).sendMail({ from: { name: settings.fromName, address: settings.fromEmail }, replyTo: settings.replyTo ?? undefined, to, subject: input.subject, html, text });
      status = "sent";
    } else error = "Email is not set up for this school";
  } catch (e) {
    status = "failed";
    error = (e instanceof Error ? e.message : String(e)).slice(0, 300);
  }
  await db.emailLog.create({ data: { schoolId: input.schoolId, to, subject: input.subject.slice(0, 200), kind: input.kind, status, error } }).catch(() => undefined);
  return status;
}

/** Runs a notification after the response has gone out, so the person never waits on the mail server. */
export function later(task: () => Promise<unknown>) {
  const safe = () => task().catch((e) => console.error("[mail] notification failed", e));
  try {
    after(safe);
  } catch {
    void safe(); // outside a request (scripts, webhooks during tests)
  }
}

export const siteUrl = () => (process.env.APP_URL ?? process.env.SITE_URL ?? "https://everestacademycentre.com").replace(/\/$/, "");
