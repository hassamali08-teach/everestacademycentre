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
  // The public site is informational only. Every retired address (old shop, registration, blog, FAQ,
  // sign-in pages of the old WordPress site) leads to an informational page; none leads to a form or a purchase.
  async redirects() {
    const to = (source: string, destination: string, permanent = true) => ({ source, destination, permanent });
    return [
      // Old fee category and fee products → the informational Tuition Fees page.
      to("/product-category/registration-admission-fees", "/tuition-fees"),
      to("/product-category/registration-admission-fees/:rest*", "/tuition-fees"),
      to("/product/:slug(.*fee.*)", "/tuition-fees"),
      to("/tuition-rates", "/tuition-fees"),
      // Old course categories → the matching section of the catalogue; old course pages → the catalogue.
      to("/product-category/grade-:n(9|10|11|12)", "/courses#grade-:n"),
      to("/product-category/esl", "/courses#esl"),
      to("/product-category/:rest*", "/courses"),
      to("/product/:slug", "/courses"),
      to("/courses/:slug", "/courses"),
      to("/shop", "/courses"),
      // Purchasing and registration are closed.
      ...["/cart", "/cart-2", "/checkout", "/checkout-2", "/lp-checkout", "/lp-checkout-2", "/register", "/register-now", "/reg", "/student-registration", "/instructor-registration", "/become_a_teacher", "/join-our-faculty", "/request-a-tutor", "/browse-a-tutor", "/faq", "/frequently-asked-questions", "/support"].map((source) =>
        to(source, "/contact"),
      ),
      // Old account and sign-in pages are not public.
      ...["/my-account", "/my-account/:rest*", "/profile", "/profile/:rest*", "/dashboard", "/wp-admin", "/wp-admin/:rest*", "/wp-login.php"].map((source) => to(source, "/", false)),
      // The blog is retired, including the three articles that lived at the top level.
      ...["/blog", "/blog/:rest*", "/blog-left-sidebar", "/blog-right-sidebar", "/blog-slider", "/feed", "/unlocking-the-power-of-critical-thinking-in-education", "/the-role-of-curiosity-in-academic-success", "/building-a-strong-study-routine-for-better-results"].map((source) =>
        to(source, "/"),
      ),
      to("/admission", "/admissions"),
      to("/school-site", "/our-school"),
    ];
  },
};

export default nextConfig;
