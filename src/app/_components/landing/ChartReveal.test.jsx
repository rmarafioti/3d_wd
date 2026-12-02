// Tests for ChartReveal: the chart waits with its bars down while it is below the screen, grows
// once scrolled into view, stays grown once scrolled past, and with reduced motion never waits.

import { describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import ChartReveal from "./ChartReveal";
import {
  stubIntersectionObserver,
  stubMatchMedia,
} from "../../../test/helpers";

import styles from "../../_styling/costChart.module.css";

function renderChart() {
  render(
    <ChartReveal className={styles.chartBox}>
      <table aria-label="Total cost over five years" />
    </ChartReveal>,
  );
}

function box() {
  return screen.getByRole("table").parentElement;
}

describe("ChartReveal", () => {
  it("renders grown, as the server sends it, until the observer places it", () => {
    stubIntersectionObserver();

    renderChart();

    expect(box()).toHaveClass(styles.chartBox);
    expect(box()).not.toHaveClass(styles.chartWaiting);
  });

  it("waits while below the screen, then grows once scrolled into view", () => {
    const observer = stubIntersectionObserver();
    renderChart();
    act(() => observer.leaveView(2000));
    const waited = box().classList.contains(styles.chartWaiting);

    act(() => observer.enterView());

    expect(waited).toBe(true);
    expect(box()).not.toHaveClass(styles.chartWaiting);
  });

  it("stays grown once scrolled past the top of the screen", () => {
    const observer = stubIntersectionObserver();
    renderChart();
    act(() => observer.enterView());

    act(() => observer.leaveView(-900));

    expect(box()).not.toHaveClass(styles.chartWaiting);
  });

  it("never waits when the device asks for reduced motion", () => {
    stubMatchMedia(true);
    const observer = stubIntersectionObserver();
    renderChart();

    act(() => observer.leaveView(2000));

    expect(box()).not.toHaveClass(styles.chartWaiting);
  });
});
