"use client";

import { useState } from "react";
import { ActionForm, type FormAction } from "./form";
import { Submit } from "./submit";

type Option = { id: number; label: string };
type ClassOption = Option & { sections: Option[]; subjects: (Option & { code: string | null })[] };

export type StudentValues = {
  id?: number;
  name?: string;
  email?: string | null;
  phone?: string | null;
  gender?: string | null;
  dob?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  studentType?: string | null;
  rollNumber?: string | null;
  fatherName?: string | null;
  fatherPhone?: string | null;
  motherName?: string | null;
  motherPhone?: string | null;
  parentEmail?: string | null;
  previousSchool?: string | null;
  note?: string | null;
  classId?: number | null;
  sectionId?: number | null;
  subjectIds?: number[];
};

export function StudentForm({ action, classes, values = {} }: { action: FormAction; classes: ClassOption[]; values?: StudentValues }) {
  const [classId, setClassId] = useState<number | "">(values.classId ?? "");
  const current = classes.find((c) => c.id === classId);
  const input = (name: keyof StudentValues, label: string, type = "text", required = false) => (
    <label className="block">
      <span className="p-label">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </span>
      <input name={name} type={type} required={required} defaultValue={(values[name] as string | null | undefined) ?? ""} className="p-input" />
    </label>
  );
  const group = (title: string, children: React.ReactNode) => (
    <fieldset className="p-card p-5 sm:p-6">
      <legend className="float-left mb-4 w-full font-semibold tracking-tight text-lg text-navy-900">{title}</legend>
      <div className="clear-both grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </fieldset>
  );

  return (
    <ActionForm action={action} className="space-y-5">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      {group(
        "Student",
        <>
          {input("name", "Full legal name", "text", true)}
          {input("email", "Email", "email")}
          {input("phone", "Phone", "tel")}
          <label className="block">
            <span className="p-label">Gender</span>
            <select name="gender" defaultValue={values.gender ?? ""} className="p-input">
              <option value="">Not specified</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Non-binary</option>
            </select>
          </label>
          {input("dob", "Date of birth", "date")}
          <label className="block">
            <span className="p-label">Enrollment type</span>
            <select name="studentType" defaultValue={values.studentType ?? ""} className="p-input">
              <option value="">Not specified</option>
              {["Part-time", "Full-time", "Mature", "International"].map((t) => (
                <option key={t}>{t}</option>
              ))}
              {values.studentType && !["Part-time", "Full-time", "Mature", "International"].includes(values.studentType) && <option>{values.studentType}</option>}
            </select>
          </label>
          {input("address", "Address")}
          {input("city", "City")}
          {input("state", "Province / state")}
          {input("country", "Country")}
          {input("previousSchool", "Previous school")}
        </>,
      )}

      {group(
        "Class and courses",
        <>
          <label className="block">
            <span className="p-label">Class</span>
            <select value={classId} onChange={(e) => setClassId(e.target.value ? Number(e.target.value) : "")} className="p-input">
              <option value="">Choose a class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="p-label">Section</span>
            <select name="sectionId" key={classId} defaultValue={values.sectionId ?? current?.sections[0]?.id ?? ""} className="p-input" disabled={!current}>
              {!current && <option value="">Choose a class first</option>}
              {current?.sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          {input("rollNumber", "Roll number")}
          <div className="sm:col-span-2 lg:col-span-3">
            <span className="p-label">Courses</span>
            {current?.subjects.length ? (
              <div className="grid max-h-64 gap-2 overflow-y-auto rounded-xl border border-line bg-ice/50 p-3 sm:grid-cols-2 lg:grid-cols-3">
                {current.subjects.map((s) => (
                  <label key={s.id} className="flex items-start gap-2 rounded-lg bg-white px-3 py-2 text-sm">
                    <input type="checkbox" name="subjectIds" value={s.id} defaultChecked={values.subjectIds?.includes(s.id)} className="mt-0.5 size-4 accent-navy-900" />
                    <span>
                      {s.code && <span className="font-semibold text-navy-900">{s.code} </span>}
                      {s.label}
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-line px-4 py-3 text-sm text-muted">{current ? "This class has no subjects yet." : "Choose a class to see its courses."}</p>
            )}
          </div>
        </>,
      )}

      {group(
        "Parents or guardians",
        <>
          {input("fatherName", "Father / guardian name")}
          {input("fatherPhone", "Father / guardian phone", "tel")}
          <span className="hidden lg:block" />
          {input("parentEmail", "Parent / guardian email", "email")}
          {input("motherName", "Mother / guardian name")}
          {input("motherPhone", "Mother / guardian phone", "tel")}
        </>,
      )}

      <div className="p-card p-5 sm:p-6">
        <label className="block">
          <span className="p-label">Office note</span>
          <textarea name="note" rows={3} defaultValue={values.note ?? ""} className="p-input" />
        </label>
      </div>

      <div className="flex justify-end">
        <Submit>{values.id ? "Save changes" : "Admit student"}</Submit>
      </div>
    </ActionForm>
  );
}
