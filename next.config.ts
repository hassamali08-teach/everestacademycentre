import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Homework and study material uploads go through server actions (files up to 15 MB).
  experimental: { serverActions: { bodySizeLimit: "16mb" } },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Keep the old WordPress URLs working after the switch.
  async redirects() {
    return [
      { source: "/product/:slug", destination: "/courses/:slug", permanent: true },
      { source: "/product-category/grade-:n(9|10|11|12)", destination: "/courses?grade=:n", permanent: true },
      { source: "/product-category/esl", destination: "/courses?grade=esl", permanent: true },
      { source: "/product-category/:rest*", destination: "/courses", permanent: true },
      { source: "/shop", destination: "/courses", permanent: true },
      { source: "/frequently-asked-questions", destination: "/faq", permanent: true },
      { source: "/register-now", destination: "/register", permanent: true },
      { source: "/student-registration", destination: "/register", permanent: true },
      { source: "/my-account", destination: "/login", permanent: false },
      // Old WordPress sign-in addresses now lead to the new portal.
      { source: "/wp-admin/:rest*", destination: "/login", permanent: false },
      { source: "/wp-admin", destination: "/login", permanent: false },
      { source: "/wp-login.php", destination: "/login", permanent: false },
      // The three articles of the old blog lived at the top level.
      { source: "/unlocking-the-power-of-critical-thinking-in-education", destination: "/blog/unlocking-the-power-of-critical-thinking-in-education", permanent: true },
      { source: "/the-role-of-curiosity-in-academic-success", destination: "/blog/the-role-of-curiosity-in-academic-success", permanent: true },
      { source: "/building-a-strong-study-routine-for-better-results", destination: "/blog/building-a-strong-study-routine-for-better-results", permanent: true },
      { source: "/admission", destination: "/admissions", permanent: true },
      { source: "/school-site", destination: "/our-school", permanent: true },
    ];
  },
};

export default nextConfig;
