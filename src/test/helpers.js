// Test helpers for the browser edges our code touches. mockFetch is the only fake network, so the
// real apiFetch runs on top of it and tests cover the request the app actually sends.

import { onTestFinished, vi } from "vitest";
import { fireEvent } from "@testing-library/react";

// A request's body as a test reads it: parsed from JSON, or a FormData body as its entries.
function readBody(body) {
  if (body === undefined) return undefined;
  if (body instanceof FormData) return Object.fromEntries(body.entries());
  return JSON.parse(body);
}

// Replaces global fetch with a route table keyed "METHOD /path", e.g.
//   mockFetch({ "GET /api/admin/accounts": { status: 200, body: { data: [] } } })
// A route value is one of:
//   { status, body }        the response (status defaults to 200; body is sent as JSON, or as
//                           raw text when it is a string)
//   { networkError: true }  fetch rejects, as when the backend can't be reached
//   [route, route, ...]     answered in order; the last one repeats
//   (call) => route         computed per call; may return a Promise to hold the response back
// Returns { calls }: every request as { method, path, headers, credentials, body }, with body
// parsed from JSON, or a FormData body (an upload to Cloudinary) as an object of its entries. An
// unknown route answers 500 with a message naming it, so a missing route shows up in the failing
// assertion instead of hiding behind the generic error.
export function mockFetch(routes) {
  const calls = [];
  const queues = {};

  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, options = {}) => {
      const method = options.method ?? "GET";
      const key = `${method} ${url}`;
      const call = {
        method,
        path: url,
        headers: options.headers ?? {},
        credentials: options.credentials,
        body: readBody(options.body),
      };
      calls.push(call);

      let route = routes[key];
      if (Array.isArray(route)) {
        queues[key] ??= [...route];
        route = queues[key].length > 1 ? queues[key].shift() : queues[key][0];
      }
      if (typeof route === "function") route = await route(call);
      if (!route) {
        route = {
          status: 500,
          body: { error: { message: `mockFetch: no route for ${key}` } },
        };
      }
      if (route.networkError) throw new TypeError("Failed to fetch");

      const status = route.status ?? 200;
      const body =
        status === 204
          ? null
          : typeof route.body === "string"
            ? route.body
            : JSON.stringify(route.body);
      return new Response(body, { status });
    }),
  );

  return { calls };
}

// A promise the test resolves or rejects by hand, for holding a response back (stale-response,
// refetch and in-progress tests).
export function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

// Replaces window.location with a stub whose assign() is a spy, so the 401 redirect can be
// asserted (jsdom can't navigate, and its own location.assign can't be spied on).
export function stubLocation() {
  const assign = vi.fn();
  vi.stubGlobal("location", { ...window.location, assign });
  return { assign };
}

// Presses Esc on an open dialog the way a browser does: fires a cancelable cancel event, and
// closes the dialog only if nothing prevented it.
export function pressEscape(dialog) {
  const event = new Event("cancel", { cancelable: true });
  dialog.dispatchEvent(event);
  if (!event.defaultPrevented) dialog.close();
}

// Selects text[start, end) in a textarea the way a site owner's drag does: sets the selection
// and fires the select event (user-event can't drag a selection inside a textarea).
export function selectText(textarea, start, end) {
  textarea.focus();
  textarea.setSelectionRange(start, end);
  fireEvent.select(textarea);
}

// jsdom has no document.execCommand; this puts insertText's text (nothing, for delete) in place of the
// focused field's selection, as a browser does, and removes itself after the test.
export function stubExecCommand() {
  document.execCommand = (command, showUi, text = "") => {
    const field = document.activeElement;
    field.setRangeText(text, field.selectionStart, field.selectionEnd, "end");
    fireEvent.input(field);
    return true;
  };
  onTestFinished(() => {
    delete document.execCommand;
  });
}

// Makes every media query report `matches` (true: the phone width useIsPhone looks for), and
// returns setMatches(next) to change it the way resizing the window does, firing "change".
// Restored after each test (restoreMocks in vitest.config.mjs).
export function stubMatchMedia(matches) {
  const state = { matches };
  const listeners = new Set();
  const query = {
    get matches() {
      return state.matches;
    },
    addEventListener: (_, listener) => listeners.add(listener),
    removeEventListener: (_, listener) => listeners.delete(listener),
  };
  vi.spyOn(window, "matchMedia").mockReturnValue(query);
  return {
    setMatches(next) {
      state.matches = next;
      listeners.forEach((listener) => listener());
    },
  };
}

// Holds every requestAnimationFrame callback until the test runs the next frame at `time` (ms),
// so an animation is stepped through frame by frame. cancelAnimationFrame drops a held one.
export function stubAnimationFrames() {
  const pending = new Map();
  let nextId = 1;
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    pending.set(nextId, callback);
    return nextId++;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
    pending.delete(id);
  });
  return {
    runFrame(time) {
      const callbacks = [...pending.values()];
      pending.clear();
      callbacks.forEach((callback) => callback(time));
    },
    hasPendingFrame: () => pending.size > 0,
  };
}

// Replaces IntersectionObserver with one the test drives: enterView() reports every observed
// element as on screen, leaveView(top) as off it, its top `top` px from the screen's top.
export function stubIntersectionObserver() {
  const observers = new Set();
  class FakeIntersectionObserver {
    constructor(callback) {
      this.callback = callback;
      this.elements = [];
      observers.add(this);
    }
    observe(element) {
      this.elements.push(element);
    }
    unobserve(element) {
      this.elements = this.elements.filter((other) => other !== element);
    }
    disconnect() {
      observers.delete(this);
    }
    takeRecords() {
      return [];
    }
  }
  function report(isIntersecting, top) {
    [...observers].forEach((observer) =>
      observer.callback(
        observer.elements.map((target) => ({
          target,
          isIntersecting,
          boundingClientRect: { top },
        })),
      ),
    );
  }
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  return {
    enterView: () => report(true, 0),
    leaveView: (top) => report(false, top),
  };
}

// Stands in for the browser's Image so a test decides when (and whether) an image "loads".
// Returns every load started, as { src, load(width, height), fail() }.
export function stubImageLoading() {
  const loads = [];
  class FakeImage {
    set src(value) {
      loads.push({
        src: value,
        load: (width, height) => {
          this.naturalWidth = width;
          this.naturalHeight = height;
          this.onload();
        },
        fail: () => this.onerror(),
      });
    }
  }
  vi.stubGlobal("Image", FakeImage);
  return loads;
}

// jsdom has no createImageBitmap and no canvas drawing, so shrinkImage falls back to the picked
// file unless this stands in for them. Every picked file decodes as a `width` × `height` photo
// (or fails to, with `fail: true`), and the canvas encodes it as a small Blob of the type asked
// for. Its pixels read as fully opaque, unless `pixels` is "transparent" (one pixel see-through)
// or "unreadable" (getImageData throws). Returns { decodes, encodes }: each decode as
// { file, options }, each encode as { width, height, type, quality }.
export function stubImageShrinking({
  width,
  height,
  fail = false,
  pixels = "opaque",
}) {
  const decodes = [];
  const encodes = [];
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn(async (file, options) => {
      decodes.push({ file, options });
      if (fail) throw new DOMException("The source image cannot be decoded.");
      return { width, height, close: vi.fn() };
    }),
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: vi.fn(),
    getImageData: vi.fn(() => {
      if (pixels === "unreadable") throw new DOMException("Insecure.");
      const data = new Uint8ClampedArray(16).fill(255);
      if (pixels === "transparent") data[7] = 128;
      return { data };
    }),
  });
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
    function (callback, type, quality) {
      encodes.push({ width: this.width, height: this.height, type, quality });
      callback(new Blob(["shrunk"], { type }));
    },
  );
  return { decodes, encodes };
}

// jsdom has no URL.createObjectURL / revokeObjectURL. Each file gets "blob:test/1",
// "blob:test/2", …; returns the revoke spy so a test can check an object URL was let go.
export function stubObjectUrls() {
  let count = 0;
  const revokeObjectURL = vi.fn();
  class FakeURL extends URL {
    static createObjectURL() {
      count += 1;
      return `blob:test/${count}`;
    }
    static revokeObjectURL = revokeObjectURL;
  }
  vi.stubGlobal("URL", FakeURL);
  return { revokeObjectURL };
}

// The first bytes of each format, for files whose bytes are read (validation's imageContentError).
export const IMAGE_BYTES = {
  "image/jpeg": [0xff, 0xd8, 0xff, 0xe0],
  "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  "image/webp": [..."RIFF\0\0\0\0WEBP"].map((char) => char.charCodeAt(0)),
  // An iPhone's HEIC: an "ftyp" box naming the "heic" brand.
  heic: [0, 0, 0, 0x18, ..."ftypheic"].map((byte) =>
    typeof byte === "string" ? byte.charCodeAt(0) : byte,
  ),
};

// A picked file of the given type and size in bytes. It starts with its type's real bytes, or
// the `bytes` given (a file named as one format holding another).
export function imageFile(
  name,
  type = "image/jpeg",
  size = 1024,
  bytes = IMAGE_BYTES[type] ?? [0],
) {
  const file = new File([new Uint8Array(bytes)], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}
