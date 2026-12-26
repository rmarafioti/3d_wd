// Tests for the single gallery page's own wiring: its fields, the 404 view, the Published switch,
// Delete Gallery and their failures, ?edit=1 opening Edit with the names taken, and the placement.

import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GalleryPage from "./page";
import { SiteOwnerDataProvider } from "../../../_context/SiteOwnerDataContext";
import { mockFetch, pressEscape } from "../../../../test/helpers";
import { toPublishAt } from "../../../_lib/publishAt";

const router = { push: vi.fn(), replace: vi.fn() };
// The page's query string; a test sets it before rendering.
let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useParams: () => ({ id: "g1" }),
  useSearchParams: () => new URLSearchParams(search),
  usePathname: () => "/dashboard/gallery/g1",
}));

const GALLERY = {
  id: "g1",
  websiteId: "w1",
  websiteName: "Stevie The Dog",
  galleryName: "Our Interior",
  slug: "our-interior",
  title: null,
  copy: null,
  status: "published",
  publishAt: null,
  publishedAt: "2026-10-31T00:00:00.000Z",
  requestNote: null,
  requestedAt: null,
  createdAt: "2026-10-31T00:00:00.000Z",
  updatedAt: "2026-10-31T00:00:00.000Z",
  images: [
    {
      id: "i1",
      src: "https://res.cloudinary.com/demo/one.jpg",
      width: 800,
      height: 600,
      altText: "Stevie",
      caption: null,
      thumbnailCrop: { x: 100, y: 0, width: 600, height: 600 },
      mobileCrop: null,
    },
  ],
};

const REQUESTED = {
  ...GALLERY,
  placement: "requested",
  requestNote: "The about page.",
  requestedAt: "2026-11-01T00:00:00.000Z",
};

// Stevie's website, holding this gallery and one other.
const WEBSITE = {
  id: "w1",
  websiteName: "Stevie The Dog",
  url: "https://www.steviethedog.com",
  active: true,
  abilities: [],
  posts: [],
  staffProfiles: [],
  faqs: [],
  galleries: [GALLERY, { ...GALLERY, id: "g2", galleryName: "The Yard" }],
};

async function setup(routes, query = "", gallery = GALLERY) {
  search = query;
  const { calls } = mockFetch({
    "GET /api/siteOwner/galleries/g1": { body: { data: gallery } },
    // The dashboard layout's websites, which Edit Gallery reads for the names already taken.
    "GET /api/siteOwner/websites": { body: { data: [WEBSITE] } },
    ...routes,
  });
  const user = userEvent.setup();
  render(
    <SiteOwnerDataProvider>
      <GalleryPage />
    </SiteOwnerDataProvider>,
  );
  await screen.findByRole("heading", { name: "Gallery Name: Our Interior" });
  return { user, calls };
}

describe("Gallery page", () => {
  it('shows the slug, "None" for empty fields and crops, and a crop\'s picture', async () => {
    await setup();

    expect(
      screen.getByText("Gallery Code:").nextElementSibling,
    ).toHaveTextContent("our-interior");
    for (const key of ["Title:", "Copy:", "Caption:", "Mobile"]) {
      expect(screen.getByText(key).nextElementSibling).toHaveTextContent(
        /^None$/,
      );
    }
    expect(
      screen.getByRole("img", { name: "Thumbnail crop of Stevie" }),
    ).toBeInTheDocument();
  });

  it("sets a draft gallery's publish date from the page through the gallery route, then goes back to /dashboard", async () => {
    const draft = { ...GALLERY, status: "draft", publishedAt: null };
    const later = toPublishAt("2030-12-01");
    const { user, calls } = await setup(
      {
        "PATCH /api/siteOwner/galleries/g1/publishAt": {
          body: { data: { ...draft, publishAt: later } },
        },
      },
      "",
      draft,
    );
    expect(
      screen.getByText(/also needs its placement before it shows/),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText("Date"), "2030-12-01");
    await user.click(screen.getByRole("button", { name: "Set publish date" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/dashboard"));
    const set = calls.find((call) => call.path.endsWith("/publishAt"));
    expect(set.method).toBe("PATCH");
    expect(set.body).toEqual({ publishAt: later });
  });

  it("shows no publish date on a published gallery", async () => {
    await setup();

    expect(screen.queryByLabelText("Date")).not.toBeInTheDocument();
  });

  it('shows "Gallery not found." with a link back to /dashboard on a 404', async () => {
    mockFetch({
      "GET /api/siteOwner/galleries/g1": {
        status: 404,
        body: { error: { message: "Gallery not found." } },
      },
    });

    render(<GalleryPage />);

    expect(await screen.findByText("Gallery not found.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to dashboard" }),
    ).toHaveAttribute("href", "/dashboard");
  });

  it("shows the API's message when the page's load fails", async () => {
    mockFetch({
      "GET /api/siteOwner/galleries/g1": {
        status: 500,
        body: { error: { message: "Something went wrong, please try again." } },
      },
    });

    render(<GalleryPage />);

    expect(
      await screen.findByText("Something went wrong, please try again."),
    ).toBeInTheDocument();
  });

  it("moves the gallery to draft straight away when the Published switch is turned off", async () => {
    const { user, calls } = await setup({
      "PATCH /api/siteOwner/galleries/g1/status": {
        body: { data: { ...GALLERY, status: "draft" } },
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
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("deletes the gallery once it is confirmed and goes back to /dashboard", async () => {
    const { user, calls } = await setup({
      "DELETE /api/siteOwner/galleries/g1": { status: 204 },
    });

    await user.click(screen.getByRole("button", { name: "Delete Gallery" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent(
      "Delete Our Interior? It will be removed from your dashboard and your website. You can restore it from Recently Deleted for 30 days.",
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Delete Gallery" }),
    );

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/dashboard"));
    expect(calls.filter((call) => call.method === "DELETE")).toHaveLength(1);
  });

  it("shows a failed status change in a dialog and leaves the switch as it was", async () => {
    const { user } = await setup({
      "PATCH /api/siteOwner/galleries/g1/status": {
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

  it("shows a failed delete in a dialog and stays on the gallery", async () => {
    const { user } = await setup({
      "DELETE /api/siteOwner/galleries/g1": {
        status: 404,
        body: { error: { message: "Gallery not found." } },
      },
    });
    await user.click(screen.getByRole("button", { name: "Delete Gallery" }));
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Delete Gallery",
      }),
    );

    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "Gallery not found.",
    );
    expect(
      screen.getByRole("heading", { name: "Gallery Name: Our Interior" }),
    ).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("opens the Edit form from ?edit=1, then drops ?edit=1", async () => {
    await setup({}, "?edit=1");

    expect(
      await screen.findByRole("dialog", { name: "Edit Gallery" }),
    ).toBeInTheDocument();
    expect(router.replace).toHaveBeenCalledWith("/dashboard/gallery/g1");
  });

  it("refuses a name another gallery on the website has, from the dashboard's websites", async () => {
    const { user } = await setup();
    await user.click(screen.getByRole("button", { name: "Edit Gallery" }));
    await user.click(
      screen.getByRole("button", { name: "Actions for gallery name" }),
    );
    await user.click(screen.getByRole("button", { name: "Edit" }));
    const nameDialog = screen.getByRole("dialog", {
      name: "Edit gallery name",
    });

    await user.clear(within(nameDialog).getByLabelText("Gallery Name"));
    await user.type(
      within(nameDialog).getByLabelText("Gallery Name"),
      "the yard",
    );

    expect(
      await within(nameDialog).findByText(
        "A gallery with this name already exists.",
      ),
    ).toBeInTheDocument();
  });

  it("closes the form and shows the edit after Edit Gallery succeeds, with no success dialog", async () => {
    const { user } = await setup({
      "PATCH /api/siteOwner/galleries/g1": {
        body: { data: { ...GALLERY, galleryName: "Inside" } },
      },
    });
    await user.click(screen.getByRole("button", { name: "Edit Gallery" }));
    await user.click(
      screen.getByRole("button", { name: "Actions for gallery name" }),
    );
    await user.click(screen.getByRole("button", { name: "Edit" }));
    const nameDialog = screen.getByRole("dialog", {
      name: "Edit gallery name",
    });
    await user.clear(within(nameDialog).getByLabelText("Gallery Name"));
    await user.type(
      within(nameDialog).getByLabelText("Gallery Name"),
      "Inside",
    );
    await user.click(within(nameDialog).getByRole("button", { name: "Save" }));

    await user.click(screen.getByRole("button", { name: "Submit Edits" }));

    expect(
      await screen.findByRole("heading", { name: "Gallery Name: Inside" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows neither its placement nor its edit before the request form is sent", async () => {
    await setup();

    expect(screen.queryByText(/^Placement:/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Edit placement" }),
    ).not.toBeInTheDocument();
  });

  it("shows the gallery's placement beside its Placement label", async () => {
    await setup({}, "", REQUESTED);

    expect(
      within(screen.getByText(/^Placement:/)).getByText("requested"),
    ).toBeInTheDocument();
  });

  it("edits its placement note, prefilled, and shows the saved note", async () => {
    const { user, calls } = await setup(
      {
        "PATCH /api/siteOwner/galleries/g1/request": {
          body: { data: { ...REQUESTED, requestNote: "The home page." } },
        },
      },
      "",
      REQUESTED,
    );
    expect(
      screen.getByText(/^Placement:/).nextElementSibling,
    ).toHaveTextContent("The about page.");

    await user.click(screen.getByRole("button", { name: "Edit placement" }));
    const dialog = screen.getByRole("dialog", {
      name: "Where should Our Interior go?",
    });
    const note = within(dialog).getByLabelText("Where on your website");
    expect(note).toHaveValue("The about page.");
    await user.clear(note);
    await user.type(note, "The home page.");
    await user.click(within(dialog).getByRole("button", { name: "Submit" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(
      screen.getByText(/^Placement:/).nextElementSibling,
    ).toHaveTextContent("The home page.");
    const patch = calls.find((call) => call.method === "PATCH");
    expect(patch.body).toEqual({ requestNote: "The home page." });
  });

  it('opens empty for a gallery sent before its note was kept, which reads "None"', async () => {
    const { user } = await setup({}, "", { ...REQUESTED, requestNote: null });

    expect(
      screen.getByText(/^Placement:/).nextElementSibling,
    ).toHaveTextContent(/^None$/);

    await user.click(screen.getByRole("button", { name: "Edit placement" }));

    expect(screen.getByLabelText("Where on your website")).toHaveValue("");
  });

  it("closes the edit on Esc, sending nothing", async () => {
    const { user, calls } = await setup({}, "", REQUESTED);
    await user.click(screen.getByRole("button", { name: "Edit placement" }));

    pressEscape(screen.getByRole("dialog"));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(calls.some((call) => call.method === "PATCH")).toBe(false);
  });
});
