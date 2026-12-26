// Tests for the single FAQ page's own wiring: its formatted answer, the 404 view, the Published
// switch with no publish date, Edit FAQ and Delete FAQ.

import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FaqPage from "./page";
import { SiteOwnerDataProvider } from "../../../_context/SiteOwnerDataContext";
import { mockFetch } from "../../../../test/helpers";

const router = { push: vi.fn(), replace: vi.fn() };
let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useParams: () => ({ id: "f1" }),
  useSearchParams: () => new URLSearchParams(search),
  usePathname: () => "/dashboard/faq/f1",
}));

const FAQ = {
  id: "f1",
  websiteId: "w1",
  websiteName: "Stevie The Dog",
  question: "When are you open?",
  answer: "**Every** day.",
  status: "published",
  publishedAt: "2026-12-01T00:00:00.000Z",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

const WEBSITE = {
  id: "w1",
  websiteName: "Stevie The Dog",
  abilities: [],
  posts: [],
  galleries: [],
  staffProfiles: [],
  faqs: [{ id: "f1" }, { id: "f2" }],
};

function renderPage() {
  render(
    <SiteOwnerDataProvider>
      <FaqPage />
    </SiteOwnerDataProvider>,
  );
}

async function setup(routes = {}, query = "") {
  search = query;
  const { calls } = mockFetch({
    "GET /api/siteOwner/faqs/f1": { body: { data: FAQ } },
    "GET /api/siteOwner/websites": { body: { data: [WEBSITE] } },
    ...routes,
  });
  const user = userEvent.setup();
  renderPage();
  await screen.findByRole("heading", { name: "Question: When are you open?" });
  return { user, calls };
}

describe("FAQ page", () => {
  it("shows the answer with its formatting", async () => {
    await setup();

    expect(screen.getByText("Every").tagName).toBe("B");
  });

  it('shows "FAQ not found." with a link back on a 404', async () => {
    search = "";
    mockFetch({
      "GET /api/siteOwner/faqs/f1": {
        status: 404,
        body: { error: { message: "FAQ not found." } },
      },
      "GET /api/siteOwner/websites": { body: { data: [WEBSITE] } },
    });
    renderPage();

    expect(await screen.findByText("FAQ not found.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to dashboard" }),
    ).toHaveAttribute("href", "/dashboard");
  });

  it("moves the FAQ to draft straight away, with no publish date to set", async () => {
    const { user, calls } = await setup({
      "PATCH /api/siteOwner/faqs/f1/status": {
        body: { data: { ...FAQ, status: "draft" } },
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
    expect(screen.queryByLabelText("Date")).not.toBeInTheDocument();
  });

  it("opens Edit from ?edit=1, and shows the edit once saved", async () => {
    const { user } = await setup(
      {
        "PATCH /api/siteOwner/faqs/f1": {
          body: { data: { ...FAQ, question: "When are you open? 2026" } },
        },
      },
      "edit=1",
    );
    expect(router.replace).toHaveBeenCalledWith("/dashboard/faq/f1");

    await user.type(screen.getByLabelText("Question"), " 2026");
    await user.click(screen.getByRole("button", { name: "Submit Edits" }));

    expect(
      await screen.findByRole("heading", {
        name: "Question: When are you open? 2026",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("warns that deleting the last FAQ deletes the FAQs section", async () => {
    const { user } = await setup({
      "GET /api/siteOwner/websites": {
        body: { data: [{ ...WEBSITE, faqs: [{ id: "f1" }] }] },
      },
    });
    await user.click(screen.getByRole("button", { name: "Delete FAQ" }));

    await waitFor(() =>
      expect(screen.getByRole("dialog")).toHaveTextContent(
        "This is your last FAQ, so your FAQs section will be deleted.",
      ),
    );
  });

  it("deletes the FAQ once confirmed and goes back to /dashboard", async () => {
    const { user, calls } = await setup({
      "DELETE /api/siteOwner/faqs/f1": { status: 204 },
    });
    await user.click(screen.getByRole("button", { name: "Delete FAQ" }));

    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Delete FAQ",
      }),
    );

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/dashboard"));
    expect(calls.filter((call) => call.method === "DELETE")).toHaveLength(1);
  });
});
