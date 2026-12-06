// Tests for RevealSection: a section waits below the screen until it is first scrolled into view
// (unless it is already in sight or above as the page loads), then stays, and with reduced
// motion is never hidden.

import { describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import RevealSection from "./RevealSection";
import {
  stubIntersectionObserver,
  stubMatchMedia,
} from "../../../test/helpers";

import styles from "../../_styling/landing.module.css";

function renderSection() {
  render(
    <RevealSection id="pricing" className={styles.section}>
      <h2>Pricing made simple. No investigator required.</h2>
    </RevealSection>,
  );
}

// A section has no role of its own without a name, so it is found through its heading.
function section() {
  return screen.getByRole("heading").parentElement;
}

describe("RevealSection", () => {
  it("renders visible, as the server sends it, until the observer places it", () => {
    stubIntersectionObserver();

    renderSection();

    expect(section()).toHaveAttribute("id", "pricing");
    expect(section()).toHaveClass(styles.section);
    expect(section()).not.toHaveClass(styles.revealBelow);
  });

  it("waits below the screen until it is scrolled into view, then shows", () => {
    const observer = stubIntersectionObserver();
    renderSection();
    act(() => observer.leaveView(2000));
    const waitedBelow = section().classList.contains(styles.revealBelow);

    act(() => observer.enterView());

    expect(waitedBelow).toBe(true);
    expect(section()).not.toHaveClass(styles.revealBelow);
  });

  it("stays visible when it is already peeking in at the foot of the screen as the page loads", () => {
    const observer = stubIntersectionObserver();
    renderSection();

    act(() => observer.leaveView(window.innerHeight - 100));

    expect(section()).not.toHaveClass(styles.revealBelow);
  });

  it("shows when it is above the screen as the page loads, as on arriving at a later section", () => {
    const observer = stubIntersectionObserver();
    renderSection();

    act(() => observer.leaveView(-900));

    expect(section()).not.toHaveClass(styles.revealBelow);
  });

  it("shows when a fast scroll carries it past the middle of the screen unreported", () => {
    const observer = stubIntersectionObserver();
    renderSection();
    act(() => observer.leaveView(2000));

    act(() => observer.leaveView(-900));

    expect(section()).not.toHaveClass(styles.revealBelow);
  });

  it("stays shown once revealed, whichever way it then leaves the screen", () => {
    const observer = stubIntersectionObserver();
    renderSection();
    act(() => observer.leaveView(2000));
    act(() => observer.enterView());

    act(() => observer.leaveView(2000));
    const shownAfterBelow = !section().classList.contains(styles.revealBelow);
    act(() => observer.leaveView(-900));

    expect(shownAfterBelow).toBe(true);
    expect(section()).not.toHaveClass(styles.revealBelow);
  });

  it("is never hidden when the device asks for reduced motion", () => {
    stubMatchMedia(true);
    const observer = stubIntersectionObserver();
    renderSection();

    act(() => observer.leaveView(2000));

    expect(section()).not.toHaveClass(styles.revealBelow);
  });
});
