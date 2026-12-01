"use client";

import { motion } from "motion/react";

// Soft fade-and-rise each time a page is opened.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: [0.21, 0.6, 0.22, 1] }}>
      {children}
    </motion.div>
  );
}
