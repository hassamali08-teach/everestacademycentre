/** "English, University Preparation (ENG4U)" with code ENG4U becomes "English, University Preparation". */
export function cleanLabel(label: string, code: string | null) {
  let out = label.trim();
  if (!code) return out;
  const c = code.trim().toLowerCase();
  for (const suffix of [`(${c})`, c]) {
    if (out.toLowerCase().endsWith(suffix)) out = out.slice(0, -suffix.length).trim();
  }
  out = out.replace(/[,(\s]+$/, "").trim();
  return out || label.trim();
}
