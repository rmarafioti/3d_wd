// Tests for StructuredData: the business's JSON-LD parses, the < escape, and the email only when
// the contact email is set.

import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import StructuredData, { toJsonLd } from "./StructuredData";

// A script has no role or label to query by, so its data is read from the rendered markup.
function renderedData() {
  const markup = renderToStaticMarkup(<StructuredData />);
  const json = markup.match(
    /^<script type="application\/ld\+json">(.*)<\/script>$/,
  )[1];
  return JSON.parse(json);
}

describe("StructuredData", () => {
  it("describes the business as a Chicago service with the contact email", () => {
    vi.stubEnv("NEXT_PUBLIC_ADMIN_CONTACT_EMAIL", "hello@example.com");

    const data = renderedData();

    expect(data).toMatchObject({
      "@type": "ProfessionalService",
      name: "3D Web Dev",
      url: "https://3dwebdev.com",
      areaServed: { "@type": "City", name: "Chicago" },
      address: {
        addressLocality: "Chicago",
        addressRegion: "IL",
        addressCountry: "US",
      },
      email: "hello@example.com",
    });
  });

  it("leaves the email out when no contact email is set", () => {
    vi.stubEnv("NEXT_PUBLIC_ADMIN_CONTACT_EMAIL", "");

    const data = renderedData();

    expect(data).not.toHaveProperty("email");
  });

  it("escapes < so the data can't close its script tag", () => {
    const json = toJsonLd({ name: "</script><script>alert(1)</script>" });

    expect(json).not.toContain("<");
    expect(JSON.parse(json).name).toBe("</script><script>alert(1)</script>");
  });
});
