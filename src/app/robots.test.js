// Tests for robots.txt: production lists the sitemap and keeps crawlers out of the dashboards;
// every other environment lets them in to read its noindex header.

import { describe, it, expect, vi } from "vitest";
import robots from "./robots";

describe("robots", () => {
  it("on production, names the sitemap and disallows the dashboards but not sign-in", () => {
    vi.stubEnv("VERCEL_ENV", "production");

    const result = robots();

    expect(result.sitemap).toBe("https://3dwebdev.com/sitemap.xml");
    expect(result.rules.disallow).toEqual(["/dashboard", "/admin"]);
  });

  it("anywhere else, allows everything and names no sitemap", () => {
    vi.stubEnv("VERCEL_ENV", "preview");

    const result = robots();

    expect(result).toEqual({ rules: { userAgent: "*", allow: "/" } });
  });
});
