"use client";

import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";
import { useState } from "react";
import { faqs } from "@/content/faq";

export function FaqList({ limit }: { limit?: number }) {
  const items = limit ? faqs.slice(0, limit) : faqs;
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="space-y-3">
      {items.map((f, i) => {
        const isOpen = open === i;
        return (
          <motion.div
            key={f.q}
            layout
            className={`overflow-hidden rounded-2xl border transition-colors duration-500 ${
              isOpen ? "border-navy-900/20 bg-white shadow-card" : "border-line bg-white/60 hover:bg-white"
            }`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : i)}
              className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left font-semibold tracking-tight text-lg text-navy-900 sm:px-8 sm:text-xl"
            >
              {f.q}
              <motion.span
                animate={{ rotate: isOpen ? 45 : 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-300 ${
                  isOpen ? "bg-navy-900 text-white" : "bg-ice text-navy-900"
                }`}
              >
                <Plus className="size-4" />
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.21, 0.6, 0.22, 1] }}
                >
                  <div className="max-w-[68ch] px-6 pb-7 pr-14 text-muted sm:px-8">
                    {f.a.length === 1 ? (
                      <p className="leading-relaxed">{f.a[0]}</p>
                    ) : (
                      <ul className="space-y-2">
                        {f.a.map((line) => (
                          <li key={line} className="flex gap-3 leading-relaxed">
                            <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-gold-500" />
                            {line}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}
