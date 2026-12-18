// Test setup, run before every test file: jest-dom matchers, RTL cleanup and wait limit, and the
// parts of <dialog>, matchMedia, scrolling and IntersectionObserver that jsdom doesn't implement.

import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup, configure } from "@testing-library/react";

// findBy and waitFor give up after 1 s by default, too short on a busy machine; a wait still ends
// as soon as what it waits for is there, so passing tests run no slower.
configure({ asyncUtilTimeout: 5000 });

afterEach(() => {
  cleanup();
});

// jsdom has no showModal() or close(). This covers what our dialogs rely on: the open
// attribute, showModal() throwing on an already-open dialog (as browsers do), and the close
// event that React's onClose listens for.
if (typeof HTMLDialogElement !== "undefined") {
  HTMLDialogElement.prototype.showModal = function showModal() {
    if (this.open) {
      throw new DOMException(
        "The dialog is already open.",
        "InvalidStateError",
      );
    }
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    if (!this.open) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
}

// jsdom has no matchMedia. Every test starts at desktop width (no media query matches);
// stubMatchMedia in helpers.js sets a phone width for one test.
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (media) => ({
    matches: false,
    media,
    addEventListener() {},
    removeEventListener() {},
  });
}

// jsdom has no scrollIntoView and only logs "not implemented" for scrollTo. Both do nothing here;
// a test that checks a scroll spies on them.
if (typeof Element !== "undefined") {
  Element.prototype.scrollIntoView = function scrollIntoView() {};
}
if (typeof window !== "undefined") {
  window.scrollTo = function scrollTo() {};
}

// jsdom has no IntersectionObserver. This one never reports anything (next/link's prefetch uses
// it too); stubIntersectionObserver in helpers.js lets a test bring an element into view.
if (typeof window !== "undefined" && !window.IntersectionObserver) {
  window.IntersectionObserver = class IntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
}
