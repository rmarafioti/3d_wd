// postFormatting: the one reader of paragraph markup (docs/api.md → Paragraph formatting). Every
// scan reads each character about once, so a long run of unmatched [ or * can't freeze the editor.

// The index of the first character from `start` that passes `isStop`, or text.length.
function scanTo(text, start, isStop) {
  let index = start;
  while (index < text.length && !isStop(text[index])) index += 1;
  return index;
}

function isLinkTextStop(char) {
  return char === "]" || char === "\n";
}

function isUrlStop(char) {
  return char === ")" || /\s/.test(char);
}

// Every [link text](url) in a paragraph, left to right. Link text has no ] or line break; the URL
// has no whitespace and ends at the first ). A port of the backend's findLinks, so both sides
// check the same links.
// - a [ whose link text never reaches ]( fails the same way for every [ before that point,
//   so the search skips past it;
// - a URL that ran out before a ) is remembered, and a later URL starting before that point
//   fails without being read again.
export function findLinks(text) {
  const links = [];
  let urlStopAt = -1;
  let open = text.indexOf("[");
  while (open !== -1) {
    const close = scanTo(text, open + 1, isLinkTextStop);
    let next = close + 1;
    if (text[close] === "]" && text[close + 1] === "(") {
      const urlStart = close + 2;
      const urlEnd =
        urlStart <= urlStopAt ? urlStopAt : scanTo(text, urlStart, isUrlStop);
      if (text[urlEnd] === ")") {
        links.push({
          linkText: text.slice(open + 1, close),
          url: text.slice(urlStart, urlEnd),
        });
        next = urlEnd + 1;
      } else {
        urlStopAt = urlEnd;
      }
    }
    open = text.indexOf("[", next);
  }
  return links;
}

// The formats by marker, longest first (rule 1 tries *** before ** before *). A format's level is
// its marker length, read as two bits: 2 is bold, 1 is italic, 3 is both.
const FORMATS = [
  { type: "boldItalic", marker: "***" },
  { type: "bold", marker: "**" },
  { type: "italic", marker: "*" },
];
const LEVEL_BY_TYPE = { italic: 1, bold: 2, boldItalic: 3 };

// A format applies only when the text between its markers isn't empty and doesn't start or end
// with a space (rule 3), so "5 * 3 * 2" stays as typed. The editor's loose reading also accepts
// empty text, or text that only ends in a space, while a format is still being typed; text that
// starts with a space never counts, so "** **" and "* *" are never offered as a format.
function isFormattable(inner, loose) {
  if (loose) return inner === "" || !/^\s/.test(inner);
  return inner !== "" && inner.trim() === inner;
}

// For each position, the next character that passes `isStop` at or after it (text.length if
// none), worked out once from the end so every lookup afterwards is immediate.
function nextStops(text, isStop) {
  const stops = new Int32Array(text.length + 2).fill(text.length);
  for (let index = text.length - 1; index >= 0; index -= 1) {
    stops[index] = isStop(text[index]) ? index : stops[index + 1];
  }
  return stops;
}

// Text with its inline formatting, as segments in order:
// - { type: "text", text };
// - { type: "link", text, url };
// - { type: "bold" | "italic" | "boldItalic", text, children }, where children are the text and
//   link segments inside it.
// Every segment but text also carries outerStart / outerEnd around its markup and innerStart /
// innerEnd around its words. Rules 1–4: read left to right; at [ try a link, at *** bold-italic,
// at ** bold, at a single * italic. If a pattern doesn't complete, only its first character shows
// as typed and reading moves on one character. A format ends at its next marker on the same
// line; while looking for it, a link is skipped whole. Formats hold links and nothing else, and
// link text is plain.
// loose is for the editor only (see isFormattable). The editor reads a whole paragraph through this,
// since it needs positions in the full text; no format or link crosses a line break, so it finds the
// same ones as parseParagraph does block by block.
function parseInline(text, { loose = false } = {}) {
  const linkTextStops = nextStops(text, isLinkTextStop);
  const urlStops = nextStops(text, isUrlStop);
  const lineEnds = nextStops(text, (char) => char === "\n");
  // Per marker, where a search for its closer last failed and the end of that line. A later
  // search for the same marker on that line, from there or further on, would read the same
  // characters and fail the same way, so it fails at once.
  const failedSearches = {};

  // The link starting at the [ at `open`, or null.
  function linkAt(open) {
    const close = linkTextStops[open + 1];
    if (text[close] !== "]" || text[close + 1] !== "(") return null;
    const urlStart = close + 2;
    const urlEnd = urlStops[urlStart];
    if (text[urlEnd] !== ")") return null;
    return {
      type: "link",
      text: text.slice(open + 1, close),
      url: text.slice(urlStart, urlEnd),
      outerStart: open,
      outerEnd: urlEnd + 1,
      innerStart: open + 1,
      innerEnd: close,
    };
  }

  // Where `marker` next occurs from `from` before `lineEnd`, skipping links whole, or -1.
  function closerFrom(marker, from, lineEnd) {
    const failed = failedSearches[marker];
    if (failed && failed.lineEnd === lineEnd && from >= failed.from) return -1;
    let index = from;
    while (index < lineEnd) {
      const link = text[index] === "[" ? linkAt(index) : null;
      if (link) {
        index = link.outerEnd;
        continue;
      }
      if (text.startsWith(marker, index)) return index;
      index += 1;
    }
    failedSearches[marker] = { from, lineEnd };
    return -1;
  }

  // The text and links inside a format, as segments.
  function linksWithin(start, end) {
    const children = [];
    let plain = "";
    let index = start;
    while (index < end) {
      const link = text[index] === "[" ? linkAt(index) : null;
      if (link) {
        if (plain) children.push({ type: "text", text: plain });
        plain = "";
        children.push(link);
        index = link.outerEnd;
        continue;
      }
      plain += text[index];
      index += 1;
    }
    if (plain) children.push({ type: "text", text: plain });
    return children;
  }

  // The format opened by `format.marker` at `open`, or null.
  function formatAt(open, { type, marker }) {
    const innerStart = open + marker.length;
    const close = closerFrom(marker, innerStart, lineEnds[open]);
    if (close === -1) return null;
    const inner = text.slice(innerStart, close);
    if (!isFormattable(inner, loose)) return null;
    return {
      type,
      text: inner,
      children: linksWithin(innerStart, close),
      outerStart: open,
      outerEnd: close + marker.length,
      innerStart,
      innerEnd: close,
    };
  }

  const segments = [];
  let plain = "";
  let index = 0;
  while (index < text.length) {
    let segment = null;
    if (text[index] === "[") {
      segment = linkAt(index);
    } else if (text[index] === "*") {
      const format = FORMATS.find(({ marker }) =>
        text.startsWith(marker, index),
      );
      segment = formatAt(index, format);
    }

    if (!segment) {
      plain += text[index];
      index += 1;
      continue;
    }
    if (plain) segments.push({ type: "text", text: plain });
    plain = "";
    segments.push(segment);
    index = segment.outerEnd;
  }
  if (plain) segments.push({ type: "text", text: plain });
  return segments;
}

const LIST_MARKER = "- ";

// A list item's text: what follows "- " at the very start of its line, trimmed. Null when the line
// isn't an item, a marker with nothing after it included (rule 8).
function listItemText(line) {
  if (!line.startsWith(LIST_MARKER)) return null;
  return line.slice(LIST_MARKER.length).trim() || null;
}

// A run of lines between lists as a block, or null when every line is blank. Blank lines at either
// end are dropped, since the space between blocks already separates them (rule 10).
function linesBlock(lines) {
  const isFilled = (line) => line.trim() !== "";
  const first = lines.findIndex(isFilled);
  if (first === -1) return null;
  const last = lines.findLastIndex(isFilled);
  const text = lines.slice(first, last + 1).join("\n");
  return { type: "lines", segments: parseInline(text) };
}

// The paragraph as the blocks it renders as, in order:
// - { type: "lines", segments }: a run of lines with no list item, one <p>;
// - { type: "list", items }: back-to-back list items, one <ul>, each item its own segments.
export function parseParagraph(text) {
  const blocks = [];
  let lines = [];
  let items = [];

  function endLines() {
    const block = linesBlock(lines);
    if (block) blocks.push(block);
    lines = [];
  }

  function endList() {
    if (items.length > 0) blocks.push({ type: "list", items });
    items = [];
  }

  for (const line of text.split("\n")) {
    const itemText = listItemText(line);
    if (itemText === null) {
      endList();
      lines.push(line);
    } else {
      endLines();
      items.push(parseInline(itemText));
    }
  }
  endLines();
  endList();
  return blocks;
}

// The whole lines a selection touches, for the List button: { from, to, lines, marked }. A
// highlight ending at the very start of a line doesn't touch that line. marked says whether every
// line with text (or the only line, blank or not) starts with the list marker.
function selectedLines(text, start, end) {
  const lastTouched = end > start && text[end - 1] === "\n" ? end - 1 : end;
  const from = start === 0 ? 0 : text.lastIndexOf("\n", start - 1) + 1;
  const lineEnd = text.indexOf("\n", lastTouched);
  const to = lineEnd === -1 ? text.length : lineEnd;
  const lines = text.slice(from, to).split("\n");
  const filled = lines.filter((line) => line.trim() !== "");
  const marked =
    filled.length > 0 && filled.every((line) => line.startsWith(LIST_MARKER));
  return { from, to, lines, marked };
}

// Whether every line the selection touches is marked as a list item, for the List button's
// pressed state.
export function isListAt(text, start, end) {
  return selectedLines(text, start, end).marked;
}

// What Return types at a cursor in a list item, its marker included, so the next line is an item too.
export const NEXT_LIST_ITEM = `\n${LIST_MARKER}`;

// The list item line the cursor is in, as { start, end, isEmpty }, or null. isEmpty is a marker with
// nothing typed after it. Null before the marker too, where Return only moves the item down a line.
export function listItemAt(text, caret) {
  const { from, to } = selectedLines(text, caret, caret);
  const line = text.slice(from, to);
  if (!line.startsWith(LIST_MARKER) || caret < from + LIST_MARKER.length) {
    return null;
  }
  return { start: from, end: to, isEmpty: listItemText(line) === null };
}

// The List button's edit: takes the marker off every line the selection touches when they all have
// it, otherwise adds it to each line without one. Blank lines are left alone, unless the selection
// is on that one line. Returned as { from, to, replacement, start, end }: replace text[from, to),
// then select [start, end), the same words as before.
export function toggleListLines(text, start, end) {
  const { from, to, lines, marked } = selectedLines(text, start, end);
  let newStart = start;
  let newEnd = end;
  let lineStart = from;
  const newLines = lines.map((line) => {
    const hasMarker = line.startsWith(LIST_MARKER);
    const isSkipped = lines.length > 1 && line.trim() === "";
    let change = 0;
    if (marked && hasMarker) change = -LIST_MARKER.length;
    if (!marked && !hasMarker && !isSkipped) change = LIST_MARKER.length;

    // A position at or after this line's start moves with the line's words. When the marker is
    // removed, one inside it stops at the line's start.
    const shift = (position) =>
      change < 0 ? Math.max(change, lineStart - position) : change;
    if (start >= lineStart) newStart += shift(start);
    if (end >= lineStart) newEnd += shift(end);
    lineStart += line.length + 1;

    if (change < 0) return line.slice(LIST_MARKER.length);
    return change > 0 ? LIST_MARKER + line : line;
  });
  return {
    from,
    to,
    replacement: newLines.join("\n"),
    start: newStart,
    end: newEnd,
  };
}

// How many * sit right before `index` (stepping left) or right from it (stepping right).
function starsBefore(text, index) {
  let count = 0;
  while (text[index - 1 - count] === "*") count += 1;
  return count;
}

function starsFrom(text, index) {
  let count = 0;
  while (text[index + count] === "*") count += 1;
  return count;
}

// The bold, italic or bold-italic run around a selection text[start, end), or null, as
// { level, outerStart, outerEnd, innerStart, innerEnd }: either the same number (1–3) of * sits
// right outside the selection on both sides, or the selection is the whole run, markers included.
export function formatRunAround(text, start, end) {
  const before = starsBefore(text, start);
  if (before >= 1 && before <= 3 && starsFrom(text, end) === before) {
    return {
      level: before,
      outerStart: start - before,
      outerEnd: end + before,
      innerStart: start,
      innerEnd: end,
    };
  }
  const leading = starsFrom(text, start);
  const trailing = starsBefore(text, end);
  if (
    leading >= 1 &&
    leading <= 3 &&
    trailing === leading &&
    end - start > leading * 2 &&
    text[start - 1] !== "*" &&
    text[end] !== "*"
  ) {
    return {
      level: leading,
      outerStart: start,
      outerEnd: end,
      innerStart: start + leading,
      innerEnd: end - leading,
    };
  }
  return null;
}

// A paragraph's links, left to right, for the editor's links list, read as the renderer reads
// them: { text, url, outerStart, outerEnd, ownLevel, ownOuterStart, ownOuterEnd, aroundLevel }.
// - ownLevel: the level of a run whose words are exactly this link (**[menu](url)**), the link's
//   own look; ownOuterStart / ownOuterEnd span that run (or just the link when it has none).
// - aroundLevel: the level of a larger run the link sits in (**see [map](url) now**), whose look
//   it takes on but can't change on its own.
export function linksInParagraph(text) {
  const links = [];
  const describe = (link, own, around) => ({
    text: link.text,
    url: link.url,
    outerStart: link.outerStart,
    outerEnd: link.outerEnd,
    ownLevel: own ? LEVEL_BY_TYPE[own.type] : 0,
    ownOuterStart: own ? own.outerStart : link.outerStart,
    ownOuterEnd: own ? own.outerEnd : link.outerEnd,
    aroundLevel: around ? LEVEL_BY_TYPE[around.type] : 0,
  });
  for (const segment of parseInline(text)) {
    if (segment.type === "link") links.push(describe(segment, null, null));
    if (!LEVEL_BY_TYPE[segment.type]) continue;
    const wrapsOneLink =
      segment.children.length === 1 && segment.children[0].type === "link";
    for (const child of segment.children) {
      if (child.type !== "link") continue;
      links.push(
        wrapsOneLink
          ? describe(child, segment, null)
          : describe(child, null, segment),
      );
    }
  }
  return links;
}

// One link's markup at a level (0 none, 1 italic, 2 bold, 3 both): **[text](url)**.
export function linkMarkup({ text, url, level }) {
  const marker = "*".repeat(level);
  return `${marker}[${text}](${url})${marker}`;
}

function positionsOf({ outerStart, outerEnd, innerStart, innerEnd }) {
  return { outerStart, outerEnd, innerStart, innerEnd };
}

// What the cursor at `caret` is inside, for the editor's buttons: { run, link }, each null or
// with positions. Formats are read loosely (see isFormattable).
// - A run is found when the cursor touches it anywhere from its opening marker to its closing
//   one. run.edge is "start" or "end" when the cursor sits just outside it (before the opening
//   marker, after the closing one), where typing is plain; inside the markers it is null, so a
//   button stays on while the site owner types, even with the cursor between the closing *.
// - A link is found when the cursor is in its text.
// - An empty run ("**", "****", "******") isn't found by reading left to right, so when no run
//   touches the cursor it is recognised from the stars around it: the same number on both sides
//   (the cursor in the middle), or four or six on one side only (the cursor just outside an
//   empty bold or bold-italic pair, with run.edge set). Two stars on one side aren't read as an
//   empty italic pair, since they could as well close bold the editor doesn't recognise.
export function formatsAtCaret(text, caret) {
  const inText = (segment) =>
    segment.innerStart <= caret && caret <= segment.innerEnd;
  const touches = (segment) =>
    segment.outerStart <= caret && caret <= segment.outerEnd;
  let run = null;
  let link = null;
  for (const segment of parseInline(text, { loose: true })) {
    if (segment.type === "link" && inText(segment)) link = segment;
    const level = LEVEL_BY_TYPE[segment.type];
    if (!level || !touches(segment)) continue;
    const edge =
      (caret === segment.outerStart && "start") ||
      (caret === segment.outerEnd && "end") ||
      null;
    // Two runs can touch the cursor when it sits between them; the one it is inside wins.
    if (run && !run.edge) continue;
    run = { level, edge, ...positionsOf(segment) };
    link =
      segment.children.find(
        (child) => child.type === "link" && inText(child),
      ) ?? link;
  }
  if (run) return { run, link: link ? positionsOf(link) : null };

  return {
    run: emptyRunAt(text, caret),
    link: link ? positionsOf(link) : null,
  };
}

// The empty run the cursor is in or just outside (see formatsAtCaret), or null.
function emptyRunAt(text, caret) {
  const before = starsBefore(text, caret);
  const after = starsFrom(text, caret);
  const emptyRun = (outerStart, level, edge) => ({
    level,
    edge,
    outerStart,
    outerEnd: outerStart + 2 * level,
    innerStart: outerStart + level,
    innerEnd: outerStart + level,
  });
  const isPair = (count) => count === 4 || count === 6;
  if (before >= 1 && before <= 3 && after === before) {
    return emptyRun(caret - before, before, null);
  }
  if (after === 0 && isPair(before)) {
    return emptyRun(caret - before, before / 2, "end");
  }
  if (before === 0 && isPair(after)) {
    return emptyRun(caret, after / 2, "start");
  }
  return null;
}
