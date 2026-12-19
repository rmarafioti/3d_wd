// A landing page section that moves up into place the first time it is scrolled into view, then
// stays. Rendered visible by the server, so it reads the same with no JavaScript.

"use client";

import { useEffect, useRef, useState } from "react";
import {
  SECTION_OBSERVER_OPTIONS,
  prefersReducedMotion,
} from "../../_lib/landingSections";

import styles from "../../_styling/landing.module.css";

export default function RevealSection({ id, className, children }) {
  const sectionRef = useRef(null);
  const [isWaitingBelow, setIsWaitingBelow] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    // The observer reports the section once on observe, then as it crosses the middle band. Only
    // a section wholly below the screen waits to move in: one peeking in at the foot of the screen
    // as the page loads, or above it (a page arriving at a section further down, or a flick past
    // the band), has been seen or passed, so it shows. Once shown it stays, so the observer stops.
    const observer = new IntersectionObserver(([entry]) => {
      const isBelowScreen = entry.boundingClientRect.top >= window.innerHeight;
      if (!entry.isIntersecting && isBelowScreen) {
        setIsWaitingBelow(true);
        return;
      }
      setIsWaitingBelow(false);
      observer.disconnect();
    }, SECTION_OBSERVER_OPTIONS);
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const classes = isWaitingBelow
    ? `${className} ${styles.revealBelow}`
    : className;

  return (
    <section ref={sectionRef} id={id} className={classes}>
      {children}
    </section>
  );
}
