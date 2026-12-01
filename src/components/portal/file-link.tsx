import { Download, ExternalLink, Paperclip } from "lucide-react";

const size = (bytes: number | null | undefined) => (!bytes ? "" : bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/** Pill link to a privately stored file. */
export function FileLink({ kind, id, name, bytes }: { kind: "homework" | "material" | "submission" | "document"; id: number; name: string; bytes?: number | null }) {
  return (
    <a href={`/api/files/${kind}/${id}`} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-2 pr-3.5 text-sm font-medium text-navy-900 transition hover:border-navy-900/40 hover:shadow-card">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sky-100 text-sky-600">
        <Paperclip className="size-3.5" />
      </span>
      <span className="truncate">{name}</span>
      {bytes ? <span className="shrink-0 text-xs font-normal text-muted">{size(bytes)}</span> : null}
      <Download className="size-3.5 shrink-0 text-muted" />
    </a>
  );
}

export function WebLink({ url }: { url: string }) {
  let host = url;
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {}
  return (
    <a href={url} target="_blank" rel="noreferrer noopener" className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-2 pr-3.5 text-sm font-medium text-navy-900 transition hover:border-navy-900/40 hover:shadow-card">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gold-500/20 text-gold-500">
        <ExternalLink className="size-3.5" />
      </span>
      <span className="truncate">{host}</span>
    </a>
  );
}
