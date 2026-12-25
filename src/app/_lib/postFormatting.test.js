// Tests for postFormatting: findLinks matches the backend's scan, and both scans stay fast on long
// unmatched markup. parseParagraph's rendering is tested through FormattedText.

import { describe, expect, it } from "vitest";
import { findLinks, parseParagraph } from "./postFormatting";

// 10,000 characters of `unit`, the paragraph limit.
function longParagraph(unit) {
  return unit.repeat(Math.ceil(10000 / unit.length)).slice(0, 10000);
}

// The fastest of `runs` timings of fn, in ms. A busy machine only adds time, so the fastest run is
// the code's own speed, while a slow scan is slow on every run.
function fastestOf(runs, fn) {
  let fastest = Infinity;
  for (let run = 0; run < runs; run++) {
    const started = performance.now();
    fn();
    fastest = Math.min(fastest, performance.now() - started);
  }
  return fastest;
}

describe("findLinks", () => {
  it("lists every link left to right, with its text and URL as typed", () => {
    expect(
      findLinks("[ ](http://x) then **[menu](https://example.com/menu)**"),
    ).toEqual([
      { linkText: " ", url: "http://x" },
      { linkText: "menu", url: "https://example.com/menu" },
    ]);
  });

  it("ends a URL at the first ) and skips text that isn't a link", () => {
    expect(
      findLinks("[no url] [menu] (https://x.com) [a](https://x.com/b)c)"),
    ).toEqual([{ linkText: "a", url: "https://x.com/b" }]);
  });
});

// The backend's test uses the same 50 ms limit.
describe("speed on long unmatched markup", () => {
  it.each([
    ["["],
    ["[a]("],
    ["*"],
    ["**"],
    ["***"],
    ["**[a]("],
    ["*a "],
    ["[a](b "],
    ["- a\n"],
    ["- \n"],
  ])("reads a 10,000-character paragraph of %j in under 50 ms", (unit) => {
    const text = longParagraph(unit);

    const elapsed = fastestOf(5, () => {
      findLinks(text);
      parseParagraph(text);
    });

    expect(elapsed).toBeLessThan(50);
  });
});
