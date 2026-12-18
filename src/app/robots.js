// robots.txt, built once per environment: production points crawlers to the sitemap and keeps
// them out of the dashboards; anywhere else lets them in, so they read its noindex header.

import { SITE_URL } from "./_lib/site";

export default function robots() {
  if (process.env.VERCEL_ENV !== "production") {
    return { rules: { userAgent: "*", allow: "/" } };
  }
  // /sign-in isn't disallowed: crawlers must reach it to read its noindex.
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/admin"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
