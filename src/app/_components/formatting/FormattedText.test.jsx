// Tests for FormattedText: every Rendering examples row of docs/api.md → Paragraph formatting, and
// only https:// links becoming <a>.

import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import FormattedText from "./FormattedText";

// These compare the rendered HTML, not roles: the markup is the behaviour here, and the contract's
// table is written as HTML. The new-tab attributes, classes and styles are the renderer's own
// choice, so they are stripped before comparing.
function renderedHtml(text) {
  const { container } = render(<FormattedText text={text} />);
  return container.innerHTML
    .replaceAll(' target="_blank" rel="noopener noreferrer"', "")
    .replaceAll(/ (class|style)="[^"]*"/g, "");
}

// A row whose output shows no block is the contents of the paragraph's one <p>.
function asBlocks(html) {
  return /^<(p|ul)>/.test(html) ? html : `<p>${html}</p>`;
}

describe("FormattedText", () => {
  // docs/api.md → Paragraph formatting → Rendering examples, row for row.
  it.each([
    ["Hello **world**", "Hello <b>world</b>"],
    ["An *easy* walk", "An <i>easy</i> walk"],
    [
      "See [our menu](https://example.com/menu).",
      'See <a href="https://example.com/menu">our menu</a>.',
    ],
    [
      "**Bold** and *italic* and [a link](https://example.com)",
      '<b>Bold</b> and <i>italic</i> and <a href="https://example.com">a link</a>',
    ],
    ["5 * 3 * 2", "5 * 3 * 2"],
    ["** not bold **", "** not bold **"],
    ["*open", "*open"],
    ["[no url]", "[no url]"],
    ["[menu] (https://example.com)", "[menu] (https://example.com)"],
    ["**across\nlines**", "**across\nlines**"],
    ["_not italic_", "_not italic_"],
    ["**a *b* c**", "<b>a *b* c</b>"],
    [
      "[**Menu**](https://example.com)",
      '<a href="https://example.com">**Menu**</a>',
    ],
    ["<b>hi</b> & more", "&lt;b&gt;hi&lt;/b&gt; &amp; more"],
    ["***both***", "<b><i>both</i></b>"],
    ["*** spaced ***", "*** spaced ***"],
    ["**a*", "*<i>a</i>"],
    [
      "**[our menu](https://example.com/menu)**",
      '<b><a href="https://example.com/menu">our menu</a></b>',
    ],
    [
      "*see [the map](https://example.com/map)*",
      '<i>see <a href="https://example.com/map">the map</a></i>',
    ],
    [
      "***[both](https://example.com)***",
      '<b><i><a href="https://example.com">both</a></i></b>',
    ],
    [
      "**[a](https://example.com/**x)**",
      '<b><a href="https://example.com/**x">a</a></b>',
    ],
    // "(preview only)": saving rejects this link, but unsaved text still renders it as typed.
    ["[menu](http://example.com)", "[menu](http://example.com)"],
    [
      "Packing list:\n- Leash\n- Water",
      "<p>Packing list:</p><ul><li>Leash</li><li>Water</li></ul>",
    ],
    [
      "- **Bold** item\n- [the map](https://example.com/map)",
      '<ul><li><b>Bold</b> item</li><li><a href="https://example.com/map">the map</a></li></ul>',
    ],
    ["Before\n- one\nAfter", "<p>Before</p><ul><li>one</li></ul><p>After</p>"],
    [
      "Before\n\n- one\n\n\nAfter",
      "<p>Before</p><ul><li>one</li></ul><p>After</p>",
    ],
    ["Intro\n\nMore\n- x", "<p>Intro\n\nMore</p><ul><li>x</li></ul>"],
    ["- a\n\n- b", "<ul><li>a</li></ul><ul><li>b</li></ul>"],
    ["- spaced   ", "<ul><li>spaced</li></ul>"],
    ["**across\n- item**", "<p>**across</p><ul><li>item**</li></ul>"],
    ["- <b>x</b>", "<ul><li>&lt;b&gt;x&lt;/b&gt;</li></ul>"],
    ["-no space", "-no space"],
    ["5 - 3 = 2", "5 - 3 = 2"],
    ["a\n  - indented", "a\n  - indented"],
    ["a\n-\nb", "a\n-\nb"],
    ["* not a bullet", "* not a bullet"],
  ])("renders %j as the contract shows", (text, html) => {
    expect(renderedHtml(text)).toBe(asBlocks(html));
  });

  it("opens a link in a new tab", () => {
    render(<FormattedText text="[our menu](https://example.com/menu)" />);

    const link = screen.getByRole("link", { name: "our menu" });

    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it.each([["[x](javascript:alert(1))"], ["[x](http://example.com)"]])(
    "shows %j as typed, with no link",
    (text) => {
      render(<FormattedText text={text} />);

      expect(screen.queryByRole("link")).not.toBeInTheDocument();
      expect(document.body).toHaveTextContent(text, {
        normalizeWhitespace: false,
      });
    },
  );
});
