// Tests for the single staff profile page's own wiring: its fields, the 404 view, the Published
// switch, Delete Staff Profile, and ?edit=1 opening Edit in the website's frame.

import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import StaffProfilePage from "./page";
import { SiteOwnerDataProvider } from "../../../_context/SiteOwnerDataContext";
import { mockFetch } from "../../../../test/helpers";

const router = { push: vi.fn(), replace: vi.fn() };
let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useParams: () => ({ id: "s1" }),
  useSearchParams: () => new URLSearchParams(search),
  usePathname: () => "/dashboard/staffProfile/s1",
}));

const PROFILE = {
  id: "s1",
  websiteId: "w1",
  websiteName: "Stevie The Dog",
  name: "Jess Rivera",
  slug: "jess-rivera",
  bio: null,
  email: "jess@example.com",
  photo: null,
  links: [{ text: "Instagram", url: "https://instagram.com/jess" }],
  status: "published",
  publishAt: null,
  publishedAt: "2026-11-01T00:00:00.000Z",
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-01T00:00:00.000Z",
  portfolio: [],
};
const STAFF_ABILITY = {
  id: "ab3",
  kind: "staffProfiles",
  status: "added",
  turnedOn: true,
  placement: null,
  frame: "portrait",
  requestNote: null,
  requestedAt: null,
};
const summary = (id, name) => ({ id, name, slug: id, status: "published" });
const WEBSITE = {
  id: "w1",
  websiteName: "Stevie The Dog",
  abilities: [STAFF_ABILITY],
  posts: [],
  galleries: [],
  staffProfiles: [summary("s1", "Jess Rivera"), summary("s2", "Sam")],
};

async function setup(routes = {}, { query = "", website = WEBSITE } = {}) {
  search = query;
  const { calls } = mockFetch({
    "GET /api/siteOwner/staffProfiles/s1": { body: { data: PROFILE } },
    "GET /api/siteOwner/websites": { body: { data: [website] } },
    ...routes,
  });
  const user = userEvent.setup();
  render(
    <SiteOwnerDataProvider>
      <StaffProfilePage />
    </SiteOwnerDataProvider>,
  );
  await screen.findByRole("heading", { name: "Name: Jess Rivera" });
  return { user, calls };
}

describe("Staff profile page", () => {
  it('shows the read-only web address, the links, and "None" for what is empty', async () => {
    await setup();

    expect(screen.getByText("jess-rivera")).toBeInTheDocument();
    expect(screen.getByText("*This can't be edited.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Instagram" })).toHaveAttribute(
      "href",
      "https://instagram.com/jess",
    );
    // Photo, Bio and Portfolio.
    expect(screen.getAllByText("None")).toHaveLength(3);
  });

  it('shows "Staff profile not found." with a link back on a 404', async () => {
    mockFetch({
      "GET /api/siteOwner/staffProfiles/s1": {
        status: 404,
        body: { error: { message: "Staff profile not found." } },
      },
      "GET /api/siteOwner/websites": { body: { data: [WEBSITE] } },
    });
    render(
      <SiteOwnerDataProvider>
        <StaffProfilePage />
      </SiteOwnerDataProvider>,
    );

    expect(
      await screen.findByText("Staff profile not found."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to dashboard" }),
    ).toHaveAttribute("href", "/dashboard");
  });

  it("moves the profile to draft straight away through its status route", async () => {
    const { user, calls } = await setup({
      "PATCH /api/siteOwner/staffProfiles/s1/status": {
        body: { data: { ...PROFILE, status: "draft" } },
      },
    });

    await user.click(screen.getByRole("switch", { name: "Published" }));

    await waitFor(() =>
      expect(screen.getByRole("switch", { name: "Published" })).toHaveAttribute(
        "aria-checked",
        "false",
      ),
    );
    expect(calls.find((call) => call.method === "PATCH").body).toEqual({
      status: "draft",
    });
  });

  it("deletes the profile once confirmed and goes back to /dashboard", async () => {
    const { user, calls } = await setup({
      "DELETE /api/siteOwner/staffProfiles/s1": { status: 204 },
    });

    await user.click(
      screen.getByRole("button", { name: "Delete Staff Profile" }),
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent(
      "Delete Jess Rivera? It will be removed from your dashboard and your website.",
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Delete Staff Profile" }),
    );

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/dashboard"));
    expect(calls.filter((call) => call.method === "DELETE")).toHaveLength(1);
  });

  it("shows a failed status change in a dialog and leaves the switch as it was", async () => {
    const { user } = await setup({
      "PATCH /api/siteOwner/staffProfiles/s1/status": {
        status: 500,
        body: { error: { message: "Something went wrong, please try again." } },
      },
    });
    await user.click(screen.getByRole("switch", { name: "Published" }));

    await screen.findByText("Something went wrong, please try again.");
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.getByRole("switch", { name: "Published" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it("shows a failed delete in a dialog and stays on the profile", async () => {
    const { user } = await setup({
      "DELETE /api/siteOwner/staffProfiles/s1": {
        status: 404,
        body: { error: { message: "Staff profile not found." } },
      },
    });
    await user.click(
      screen.getByRole("button", { name: "Delete Staff Profile" }),
    );
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Delete Staff Profile",
      }),
    );

    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "Staff profile not found.",
    );
    expect(
      screen.getByRole("heading", { name: "Name: Jess Rivera" }),
    ).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("warns that deleting the last member deletes the staff", async () => {
    const { user } = await setup(
      {},
      {
        website: { ...WEBSITE, staffProfiles: [summary("s1", "Jess Rivera")] },
      },
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Edit Staff Profile" }),
      ).toBeEnabled(),
    );

    await user.click(
      screen.getByRole("button", { name: "Delete Staff Profile" }),
    );

    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Jess Rivera is your last staff member, so your staff will be deleted.",
    );
  });

  it("opens Edit from ?edit=1 once the websites give the frame, then drops ?edit=1", async () => {
    await setup({}, { query: "edit=1" });

    expect(
      await screen.findByRole("dialog", { name: "Edit Staff Profile" }),
    ).toBeInTheDocument();
    expect(router.replace).toHaveBeenCalledWith("/dashboard/staffProfile/s1");
  });
});
