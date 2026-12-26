// InfoButton: a button that shows a short explanation in a box on hover, keyboard focus or a tap, and
// always as its description for screen readers (an ability's "i", a greyed Navbar link).

"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import styles from "../../_styling/infoButton.module.css";

// The box's width where nothing else sets it, in px (16rem).
export const INFO_WIDTH = 256;

// info: the explanation. placeBox(button): the box's place on screen, { top, left or right, width },
// measured when it opens. Every other prop is the button's.
export default function InfoButton({ info, placeBox, children, ...props }) {
  const [position, setPosition] = useState(null); // null while closed
  // Opened by a click or tap, so it stays until the next one: a finger has no hover to hold it open.
  const [pinned, setPinned] = useState(false);
  const buttonRef = useRef(null);
  const infoId = useId();
  const open = position !== null;

  // While open: a fixed box doesn't move with the page or a list, so it is placed again on every
  // scroll or resize (a tap often nudges the page), and a press anywhere else closes it.
  useEffect(() => {
    if (!open) return;
    function follow() {
      setPosition(placeBox(buttonRef.current));
    }
    function handlePointerDown(event) {
      if (buttonRef.current.contains(event.target)) return;
      setPosition(null);
      setPinned(false);
    }
    document.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open, placeBox]);

  function show() {
    setPosition(placeBox(buttonRef.current));
  }

  function hide() {
    setPosition(null);
    setPinned(false);
  }

  function handleClick() {
    if (pinned) {
      hide();
      return;
    }
    show();
    setPinned(true);
  }

  // Hover is the mouse's alone: a tap also reports one, which would open the box before its click.
  function handlePointerEnter(event) {
    if (event.pointerType === "mouse") show();
  }

  function handlePointerLeave(event) {
    if (event.pointerType === "mouse" && !pinned) hide();
  }

  function handleKeyDown(event) {
    if (event.key === "Escape") hide();
  }

  return (
    <>
      {/* Click as well as focus: iPhone Safari doesn't focus a tapped button. */}
      <button
        {...props}
        ref={buttonRef}
        type="button"
        aria-describedby={infoId}
        aria-expanded={open}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onFocus={show}
        onBlur={hide}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        {children}
      </button>
      {/* In the body, so the box takes none of the text style around its button (an ability's name is
          bold and never wraps) and nothing clips it. Always there, so the button's description is too
          while the box is hidden. Its place is measured on screen, which no class can hold. */}
      {createPortal(
        <span
          id={infoId}
          role="tooltip"
          hidden={!open}
          className={styles.info}
          style={position ?? undefined}
        >
          {info}
        </span>,
        document.body,
      )}
    </>
  );
}
