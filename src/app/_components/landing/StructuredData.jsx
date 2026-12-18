// The landing page's structured data: the business as a local service, in a JSON-LD block that
// search engines read and browsers never run.

import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from "../../_lib/site";

// Escapes < so nothing in the data can close the script tag (Next's JSON-LD guide).
export function toJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function business() {
  const email = process.env.NEXT_PUBLIC_ADMIN_CONTACT_EMAIL;
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/apple-icon.png`,
    image: `${SITE_URL}/apple-icon.png`,
    description: SITE_DESCRIPTION,
    areaServed: { "@type": "City", name: "Chicago" },
    // A service area business: the city, with no street address.
    address: {
      "@type": "PostalAddress",
      addressLocality: "Chicago",
      addressRegion: "IL",
      addressCountry: "US",
    },
    ...(email ? { email } : {}),
  };
}

export default function StructuredData() {
  return (
    <script
      type="application/ld+json"
      // The app's one raw HTML: data written here, never user content (eslint.config.mjs).
      dangerouslySetInnerHTML={{ __html: toJsonLd(business()) }}
    />
  );
}
