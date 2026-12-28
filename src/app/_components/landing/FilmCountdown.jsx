// The hero's opening: a film countdown leader counting 3, D, W, D, then the hero copy and
// the page fading in. Played when a visitor opens the site, not on a return; a key or a scroll skips it.

"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { prefersReducedMotion } from "../../_lib/landingSections";

import styles from "../../_styling/filmCountdown.module.css";

// The business's initials, one per turn of the sweep.
const COUNTDOWN = ["3", "D", "W", "D"];

// A refresh, or Back and Forward, is a return to the page, not an opening.
function isNewNavigation() {
  const [navigation] = performance.getEntriesByType("navigation");
  return !navigation || navigation.type === "navigate";
}

// Arriving from another of this site's pages (the sign-in page's links) is a return too. A typed
// address, a bookmark or another site's link opens the site. Nothing is stored: the browser's own
// record of how the page was reached is enough.
function cameFromThisSite() {
  if (!document.referrer) return false;
  return new URL(document.referrer).origin === window.location.origin;
}

function shouldPlayNow() {
  return !prefersReducedMotion() && isNewNavigation() && !cameFromThisSite();
}

// The server renders the copy alone, so the page reads the same with no JavaScript; the client's
// answer takes over once the page hydrates.
function shouldPlayOnServer() {
  return false;
}

// How the page was reached never changes while it is open, so there is nothing to subscribe to.
function subscribe() {
  return () => {};
}

export default function FilmCountdown({ children }) {
  const shouldPlay = useSyncExternalStore(
    subscribe,
    shouldPlayNow,
    shouldPlayOnServer,
  );
  const [hasEnded, setHasEnded] = useState(false);
  const copyRef = useRef(null);
  const isPlaying = shouldPlay && !hasEnded;

  useEffect(() => {
    if (!isPlaying) return;
    const copy = copyRef.current;
    function end() {
      setHasEnded(true);
    }
    // Only the copy's own fade-in, the last animation, ends it: an animation inside the copy
    // reaches this listener too.
    function handleCopyShown(event) {
      if (event.target === copy) end();
    }
    copy.addEventListener("animationend", handleCopyShown);
    // A key skips it, so a Tab never lands on a link still out of sight; a click doesn't, so the
    // navbar can be used while it plays.
    window.addEventListener("keydown", end);
    // A scroll skips it too, the navbar's section links' included: the sections below are out of
    // sight until it ends.
    window.addEventListener("scroll", end, { passive: true });
    return () => {
      copy.removeEventListener("animationend", handleCopyShown);
      window.removeEventListener("keydown", end);
      window.removeEventListener("scroll", end);
    };
  }, [isPlaying]);

  // The wrappers stay in the page whether it plays or not (display: contents when it doesn't), so
  // ending it never remounts the copy, and a Tab that skips it keeps its focus.
  return (
    <div
      className={isPlaying ? `${styles.stage} ${styles.playing}` : styles.stage}
    >
      {isPlaying && (
        <div className={styles.leader} aria-hidden="true">
          <div className={styles.screen}>
            <div className={styles.sweep} />
            <div className={styles.square}>
              <div className={styles.rings} />
            </div>
            <div className={styles.crosshairs} />
            <div className={styles.tick} />
            <div className={`${styles.tick} ${styles.movingTick}`} />
            {/* Under the characters, so the dirt never crosses them. */}
            <div className={styles.dust} />
            <div className={styles.lightDust} />
            <div className={`${styles.square} ${styles.characters}`}>
              {COUNTDOWN.map((character, index) => (
                <span
                  key={`${index}-${character}`}
                  className={styles.character}
                >
                  {character}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
      <div ref={copyRef} className={styles.copy}>
        {children}
      </div>
    </div>
  );
}
