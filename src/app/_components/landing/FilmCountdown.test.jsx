// Tests for FilmCountdown: it plays when the site is opened, never on a return, refresh, Back or with
// reduced motion; it ends once the copy has faded in, or on a key or a scroll, never on a click.

import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FilmCountdown from "./FilmCountdown";
import { stubMatchMedia } from "../../../test/helpers";

function renderCountdown() {
  render(
    <FilmCountdown>
      <h1>Now showing, your business.</h1>
      <a href="#contact">Contact me</a>
    </FilmCountdown>,
  );
}

// How the visitor reached the page: the navigation's type and the page they came from.
function arrive({ type = "navigate", referrer = "" } = {}) {
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type }]);
  vi.spyOn(Document.prototype, "referrer", "get").mockReturnValue(referrer);
}

// The leader is hidden from screen readers, so its characters are found with hidden: true.
function leaderCharacter(character) {
  return screen.queryAllByText(character, { hidden: true });
}

describe("FilmCountdown", () => {
  it("plays 3, D, W, D when the site is opened from a typed address or bookmark", () => {
    stubMatchMedia(false);
    arrive();

    renderCountdown();

    expect(leaderCharacter("3")).toHaveLength(1);
    expect(leaderCharacter("D")).toHaveLength(2);
    expect(leaderCharacter("W")).toHaveLength(1);
  });

  it("plays when the site is opened from another site's link", () => {
    stubMatchMedia(false);
    arrive({ referrer: "https://www.google.com/" });

    renderCountdown();

    expect(leaderCharacter("W")).toHaveLength(1);
  });

  it("keeps the hero copy readable by screen readers while it plays", () => {
    stubMatchMedia(false);
    arrive();

    renderCountdown();

    expect(leaderCharacter("W")).toHaveLength(1);
    expect(
      screen.getByRole("heading", { name: "Now showing, your business." }),
    ).toBeInTheDocument();
  });

  it("doesn't play on a return from another of the site's pages", () => {
    stubMatchMedia(false);
    arrive({ referrer: `${window.location.origin}/sign-in` });

    renderCountdown();

    expect(leaderCharacter("W")).toHaveLength(0);
    expect(screen.getByRole("heading")).toBeInTheDocument();
  });

  it("doesn't play on a refresh", () => {
    stubMatchMedia(false);
    arrive({ type: "reload" });

    renderCountdown();

    expect(leaderCharacter("W")).toHaveLength(0);
  });

  it("doesn't play on Back or Forward", () => {
    stubMatchMedia(false);
    arrive({ type: "back_forward" });

    renderCountdown();

    expect(leaderCharacter("W")).toHaveLength(0);
  });

  it("never plays with reduced motion", () => {
    stubMatchMedia(true);
    arrive();

    renderCountdown();

    expect(leaderCharacter("W")).toHaveLength(0);
  });

  it("ends once the copy has faded in", () => {
    stubMatchMedia(false);
    arrive();
    renderCountdown();

    fireEvent.animationEnd(screen.getByRole("heading").parentElement);

    expect(leaderCharacter("W")).toHaveLength(0);
  });

  it("keeps playing when an animation inside the copy ends", () => {
    stubMatchMedia(false);
    arrive();
    renderCountdown();

    fireEvent.animationEnd(screen.getByRole("heading"));

    expect(leaderCharacter("W")).toHaveLength(1);
  });

  it("keeps playing on a click", async () => {
    stubMatchMedia(false);
    arrive();
    const user = userEvent.setup();
    renderCountdown();

    await user.click(document.body);

    expect(leaderCharacter("W")).toHaveLength(1);
  });

  it("is skipped by a scroll, since the sections below are out of sight while it plays", () => {
    stubMatchMedia(false);
    arrive();
    renderCountdown();

    fireEvent.scroll(window);

    expect(leaderCharacter("W")).toHaveLength(0);
  });

  it("is skipped by a key, and a Tab lands on the copy's link", async () => {
    stubMatchMedia(false);
    arrive();
    const user = userEvent.setup();
    renderCountdown();

    await user.tab();

    expect(leaderCharacter("W")).toHaveLength(0);
    expect(screen.getByRole("link", { name: "Contact me" })).toHaveFocus();
  });
});
