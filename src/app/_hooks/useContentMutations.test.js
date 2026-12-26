// Tests for the requests posts, galleries, staff profiles and FAQs share, sent through each type's own
// hook: the ones no page or form test sends, since those forms are tested with a spy for their save.

import { describe, expect, it } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useGalleries } from "./useGalleries";
import { useStaffProfile } from "./useStaffProfile";
import { useStaffProfiles } from "./useStaffProfiles";
import { mockFetch } from "../../test/helpers";

describe("content requests", () => {
  it("creates a gallery with its full form", async () => {
    const gallery = { id: "g1", galleryName: "Inside" };
    const form = { websiteId: "w1", galleryName: "Inside", images: [] };
    const { calls } = mockFetch({
      "POST /api/siteOwner/galleries": { status: 201, body: { data: gallery } },
    });
    const { result } = renderHook(() => useGalleries());

    await expect(result.current.create(form)).resolves.toEqual(gallery);

    expect(calls[0].body).toEqual(form);
  });

  it("creates a website's staff in one request", async () => {
    const staff = [{ id: "s1", name: "Jess" }];
    const form = {
      websiteId: "w1",
      status: "published",
      profiles: [{ name: "Jess" }],
    };
    const { calls } = mockFetch({
      "POST /api/siteOwner/staffProfiles/batch": {
        status: 201,
        body: { data: staff },
      },
    });
    const { result } = renderHook(() => useStaffProfiles());

    await expect(result.current.createMany(form)).resolves.toEqual(staff);

    expect(calls).toHaveLength(1);
    expect(calls[0].body).toEqual(form);
  });

  it.each([
    {
      mutation: "update",
      path: "/api/siteOwner/staffProfiles/s1",
      value: { name: "Jess Rivera", bio: null },
      body: { name: "Jess Rivera", bio: null },
    },
    {
      mutation: "setPublishAt",
      path: "/api/siteOwner/staffProfiles/s1/publishAt",
      value: "2030-11-20T06:00:00.000Z",
      body: { publishAt: "2030-11-20T06:00:00.000Z" },
    },
  ])(
    "sends a staff profile's $mutation and shows the profile returned",
    async ({ mutation, path, value, body }) => {
      const saved = { id: "s1", name: "As saved" };
      const { calls } = mockFetch({
        "GET /api/siteOwner/staffProfiles/s1": {
          body: { data: { id: "s1", name: "Jess" } },
        },
        [`PATCH ${path}`]: { body: { data: saved } },
      });
      const { result } = renderHook(() => useStaffProfile("s1"));
      await waitFor(() => expect(result.current.loading).toBe(false));

      await act(() => result.current[mutation](value));

      expect(calls.find((call) => call.method === "PATCH").body).toEqual(body);
      expect(result.current.data).toEqual(saved);
    },
  );
});
