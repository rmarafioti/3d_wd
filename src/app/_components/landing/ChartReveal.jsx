// The cost chart's box, whose bars grow into place once it is scrolled into view, then show their
// numbers. Rendered with the bars in place by the server, so it reads the same with no JavaScript.

"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../../_lib/landingSections";

import styles from "../../_styling/costChart.module.css";

// The chart counts as in view once it reaches the middle 40% of the screen, as a section does, so
// the bars grow where the visitor is looking.
const OBSERVER_OPTIONS = { rootMargin: "-30% 0px -30% 0px" };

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
    }, OBSERVER_OPTIONS);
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
