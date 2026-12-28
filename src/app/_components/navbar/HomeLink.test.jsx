// Tests for HomeLink: the logo leads to the signed-in user's dashboard, or to / signed
// out, and scrolls to the top on the landing page itself.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import HomeLink from "./HomeLink";
import { AuthContext } from "../../_context/AuthContext";
import { stubMatchMedia } from "../../../test/helpers";

const navigation = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
}));

function renderWithUser(user) {
  return render(
    <AuthContext.Provider value={{ user, setUser: vi.fn() }}>
      <HomeLink />
      <article id="main-content">
        <h1 tabIndex={-1}>Now showing, your business.</h1>
      </article>
    </AuthContext.Provider>,
  );
}

// Clicks the logo and says whether it took the click over from the browser. The link's own
// navigation is stopped after that, since jsdom can't navigate.
function clickLogo(options) {
  const link = screen.getByRole("link", { name: "3D Web Dev home" });
  const click = createEvent.click(link, options);
  fireEvent(link, click);
  return click.defaultPrevented;
}

describe("HomeLink", () => {
  beforeEach(() => {
    navigation.pathname = "/";
  });

  it("scrolls the landing page to the top and focuses the hero heading", () => {
    stubMatchMedia(true);
    const scroll = vi.spyOn(window, "scrollTo");
    renderWithUser(null);

    clickLogo();

    expect(scroll).toHaveBeenCalledWith(0, 0);
    expect(screen.getByRole("heading")).toHaveFocus();
  });

  it("leaves a click for a new tab to the browser", () => {
    const scroll = vi.spyOn(window, "scrollTo");
    renderWithUser(null);

    const wasTakenOver = clickLogo({ metaKey: true });

    expect(wasTakenOver).toBe(false);
    expect(scroll).not.toHaveBeenCalled();
  });

  it("leads to the landing page when no one is signed in", () => {
    renderWithUser(null);

    expect(
      screen.getByRole("link", { name: "3D Web Dev home" }),
    ).toHaveAttribute("href", "/");
  });

  it.each([
    ["admin", "/admin"],
    ["site_owner", "/dashboard"],
  ])("leads a signed-in %s to %s", (role, home) => {
    renderWithUser({ id: "u1", name: "Rich", email: "a@example.com", role });

    expect(
      screen.getByRole("link", { name: "3D Web Dev home" }),
    ).toHaveAttribute("href", home);
  });
});
