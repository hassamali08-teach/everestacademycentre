import type { ReactNode } from "react";

/**
 * Renders a blog post written in a small, safe text format (never raw HTML):
 *   blank line = new paragraph · "## Heading" · "- item" or "1. item" lists · **bold** · [text](https://link)
 */

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g;
  let last = 0;
  for (const m of text.matchAll(pattern)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined)
      out.push(
        <strong key={m.index} className="font-semibold text-navy-900">
          {m[1]}
        </strong>,
      );
    else
      out.push(
        <a key={m.index} href={m[3]} className="font-medium text-sky-600 underline decoration-sky-500/40 underline-offset-4 hover:decoration-sky-600" {...(m[3].startsWith("http") ? { target: "_blank", rel: "noreferrer noopener" } : {})}>
          {m[2]}
        </a>,
      );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function PostBody({ body }: { body: string }) {
  const blocks = body
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="text-[1.07rem] leading-[1.85] text-ink/85">
      {blocks.map((block, i) => {
        if (/^#{2,3}\s/.test(block)) {
          return (
            <h2 key={i} className="mb-4 mt-12 text-[1.7rem] font-semibold leading-tight tracking-[-0.02em] text-navy-900 first:mt-0">
              {block.replace(/^#+\s*/, "")}
            </h2>
          );
        }
        const lines = block.split("\n");
        const bullets = lines.every((l) => /^[-*]\s+/.test(l));
        const numbers = lines.every((l) => /^\d+[.)]\s+/.test(l));
        if (bullets || numbers) {
          const List = numbers ? "ol" : "ul";
          return (
            <List key={i} className={`mb-6 space-y-2.5 pl-6 ${numbers ? "list-decimal" : "list-disc"} marker:text-sky-600`}>
              {lines.map((l, j) => (
                <li key={j} className="pl-1.5">
                  {inline(l.replace(/^([-*]|\d+[.)])\s+/, ""))}
                </li>
              ))}
            </List>
          );
        }
        return (
          <p key={i} className="mb-6">
            {inline(lines.join(" "))}
          </p>
        );
      })}
    </div>
  );
}
