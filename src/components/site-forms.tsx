"use client";

import { useState } from "react";
import { ActionForm, type FormAction } from "@/components/portal/form";
import { Submit } from "@/components/portal/submit";

const field = "w-full rounded-2xl border border-line bg-white px-4 py-3 text-[0.95rem] outline-none transition placeholder:text-muted/60 focus:border-sky-500 focus:ring-4 focus:ring-sky-100";
const label = "mb-1.5 block text-sm font-semibold text-navy-900";

const fileField = "w-full rounded-2xl border border-dashed border-line bg-ice/50 px-3 py-2.5 text-sm text-ink/80 file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-navy-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:border-sky-500";
const docTypes = ".pdf,.png,.jpg,.jpeg,.webp";

// Hidden field that real visitors never fill in; bots usually do.
const Honeypot = () => <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute left-[-9999px] h-0 w-0 opacity-0" />;

export function ContactForm({ action, topics }: { action: FormAction; topics: string[] }) {
  return (
    <ActionForm action={action} className="relative grid gap-4 sm:grid-cols-2">
      <Honeypot />
      <label>
        <span className={label}>First name *</span>
        <input name="firstName" required autoComplete="given-name" className={field} />
      </label>
      <label>
        <span className={label}>Last name *</span>
        <input name="lastName" required autoComplete="family-name" className={field} />
      </label>
      <label>
        <span className={label}>Email *</span>
        <input name="email" type="email" required autoComplete="email" className={field} />
      </label>
      <label>
        <span className={label}>Phone</span>
        <input name="phone" type="tel" autoComplete="tel" className={field} />
      </label>
      <label className="sm:col-span-2">
        <span className={label}>Reason for contact *</span>
        <select name="topic" required className={field}>
          {topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label className="sm:col-span-2">
        <span className={label}>Message *</span>
        <textarea name="message" required minLength={10} rows={5} className={field} />
      </label>
      <div className="sm:col-span-2">
        <Submit className="btn-primary shine !px-8 !py-3.5">Send message</Submit>
      </div>
    </ActionForm>
  );
}

type ClassOption = { id: number; label: string; sections: { id: number; label: string }[]; subjects: { id: number; label: string; code: string | null }[] };

export function ApplicationForm({ action, classes }: { action: FormAction; classes: ClassOption[] }) {
  const [classId, setClassId] = useState<number | "">("");
  const current = classes.find((c) => c.id === classId);
  const section = (title: string, step: number, children: React.ReactNode) => (
    <fieldset className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-9">
      <legend className="float-left mb-6 flex w-full items-center gap-3 font-semibold tracking-tight text-2xl text-navy-900">
        <span className="grid size-9 place-items-center rounded-full bg-navy-900 text-sm font-semibold text-gold-400">{step}</span>
        {title}
      </legend>
      <div className="clear-both grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
  const input = (name: string, text: string, type = "text", required = false, auto?: string) => (
    <label>
      <span className={label}>
        {text}
        {required ? " *" : ""}
      </span>
      <input name={name} type={type} required={required} autoComplete={auto} className={field} />
    </label>
  );

  return (
    <ActionForm action={action} className="relative space-y-6">
      <Honeypot />
      {section(
        "Student’s personal information",
        1,
        <>
          {input("name", "Student’s legal name", "text", true, "name")}
          {input("email", "Email", "email", true, "email")}
          {input("phone", "Phone", "tel", false, "tel")}
          {input("dob", "Date of birth", "date")}
          <label>
            <span className={label}>Gender</span>
            <select name="gender" className={field} defaultValue="">
              <option value="">Prefer not to say</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Non-binary</option>
            </select>
          </label>
          {input("motherTongue", "Mother tongue")}
          {input("address", "Address", "text", false, "street-address")}
          {input("city", "City", "text", false, "address-level2")}
          {input("state", "Province / state", "text", false, "address-level1")}
          {input("country", "Country", "text", false, "country-name")}
        </>,
      )}

      {section(
        "Admission details",
        2,
        <>
          <label>
            <span className={label}>Class *</span>
            <select required value={classId} onChange={(e) => setClassId(e.target.value ? Number(e.target.value) : "")} className={field}>
              <option value="">Select class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={label}>Enrollment option *</span>
            <select name="sectionId" required key={classId} className={field} disabled={!current} defaultValue="">
              <option value="">{current ? "Select option" : "Select a class first"}</option>
              {current?.sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-2">
            <span className={label}>Courses you want to take</span>
            {current?.subjects.length ? (
              <div className="grid max-h-72 gap-2 overflow-y-auto rounded-2xl border border-line bg-ice/60 p-3 sm:grid-cols-2">
                {current.subjects.map((s) => (
                  <label key={s.id} className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-white px-3.5 py-2.5 text-sm transition hover:shadow-card">
                    <input type="checkbox" name="subjectIds" value={s.id} className="mt-0.5 size-4 accent-navy-900" />
                    <span>
                      {s.code && <span className="font-semibold text-navy-900">{s.code} </span>}
                      {s.label}
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-sm text-muted">{current ? "Our office will help you choose courses for this class." : "Select a class to see its courses."}</p>
            )}
          </div>
          {input("previousSchool", "Previous school")}
          {input("previousClass", "Last grade completed")}
        </>,
      )}

      {section(
        "Documents (optional)",
        3,
        <>
          <p className="text-sm leading-relaxed text-muted sm:col-span-2">You can attach these now or send them to the admissions office later. Files are stored privately and only our admissions staff can open them. PDF, JPG or PNG, up to 6 MB each.</p>
          <label>
            <span className={label}>Photo ID or passport</span>
            <input name="idDocument" type="file" accept={docTypes} className={fileField} />
          </label>
          <label>
            <span className={label}>Latest transcript or report card</span>
            <input name="transcript" type="file" accept={docTypes} className={fileField} />
          </label>
        </>,
      )}

      {section(
        "Parent or guardian",
        4,
        <>
          {input("parentName", "Parent / guardian name")}
          {input("parentPhone", "Parent / guardian phone", "tel")}
          <label className="sm:col-span-2">
            <span className={label}>Parent / guardian email</span>
            <input name="parentEmail" type="email" autoComplete="off" className={field} />
            <span className="mt-1.5 block text-xs text-muted">Used to give the parent their own portal login. Leave empty for adult students.</span>
          </label>
          <label className="sm:col-span-2">
            <span className={label}>How did you hear about us?</span>
            <select name="heardFrom" className={field} defaultValue="">
              <option value="">Select one</option>
              {["Google", "Facebook", "Instagram", "Friends & Family", "Banner", "Flyer", "Internet Search"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
          <label className="flex items-start gap-3 text-sm text-ink/85 sm:col-span-2">
            <input type="checkbox" name="agree" required className="mt-0.5 size-4 accent-navy-900" />
            I confirm the information above is correct and agree that the school may contact me about this application.
          </label>
        </>,
      )}

      <div className="flex flex-wrap items-center gap-4">
        <Submit className="btn-gold shine !px-9 !py-4 !text-base">Submit application</Submit>
        <p className="text-sm text-muted">Uploading documents can take a moment on a slow connection.</p>
      </div>
    </ActionForm>
  );
}

export function CourseOrderForm({ action, slug, code, price }: { action: FormAction; slug: string; code: string; price: string }) {
  return (
    <ActionForm action={action} className="relative grid gap-4 sm:grid-cols-2">
      <Honeypot />
      <input type="hidden" name="course" value={slug} />
      <label>
        <span className={label}>Student’s legal name *</span>
        <input name="name" required autoComplete="name" className={field} />
      </label>
      <label>
        <span className={label}>Email *</span>
        <input name="email" type="email" required autoComplete="email" className={field} />
      </label>
      <label>
        <span className={label}>Phone</span>
        <input name="phone" type="tel" autoComplete="tel" className={field} />
      </label>
      <label>
        <span className={label}>Parent or guardian (if under 18)</span>
        <input name="parentName" className={field} />
      </label>
      <label className="sm:col-span-2">
        <span className={label}>Parent or guardian email (if under 18)</span>
        <input name="parentEmail" type="email" autoComplete="off" className={field} />
      </label>
      <label className="flex items-start gap-3 text-sm text-ink/85 sm:col-span-2">
        <input type="checkbox" name="agree" required className="mt-0.5 size-4 accent-navy-900" />
        I confirm the information is correct and agree that the school may contact me about this order.
      </label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Submit className="btn-gold shine !px-8 !py-3.5">
          Continue to payment, {price}
        </Submit>
        <p className="text-sm text-muted">You pay for {code} on the next page.</p>
      </div>
    </ActionForm>
  );
}
