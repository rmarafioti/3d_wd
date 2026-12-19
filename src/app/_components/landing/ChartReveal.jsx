// The cost chart's box, whose bars grow into place once it is scrolled into view, then show their
// numbers. Rendered with the bars in place by the server, so it reads the same with no JavaScript.

"use client";

import { useEffect, useRef, useState } from "react";
import {
  CHART_OBSERVER_OPTIONS,
  prefersReducedMotion,
} from "../../_lib/landingSections";

import styles from "../../_styling/costChart.module.css";

export default function ChartReveal({ className, children }) {
  const boxRef = useRef(null);
  const [isWaiting, setIsWaiting] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    // Only a chart still below the screen waits to grow: one scrolled past stays as it is, so
    // scrolling back up to it doesn't replay the motion from the top.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsWaiting(false);
        return;
      }
      if (entry.boundingClientRect.top > 0) setIsWaiting(true);
    }, CHART_OBSERVER_OPTIONS);
    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, []);

  const classes = isWaiting ? `${className} ${styles.chartWaiting}` : className;

  return (
    <div ref={boxRef} className={classes}>
      {children}
    </div>
  );
}
