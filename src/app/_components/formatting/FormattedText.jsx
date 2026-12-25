// FormattedText: renders one paragraph's text with its formatting (docs/api.md → Paragraph
// formatting) as its own <p> and <ul> blocks, building elements and never raw HTML, so <, > and &
// in the text show as typed.

import { isHttpsUrl } from "../../_lib/validation";
import { parseParagraph } from "../../_lib/postFormatting";

import styles from "../../_styling/formattedText.module.css";

// A link is only built for an https:// URL; any other shows its characters as typed (rule 7).
// Saved posts can't hold one (saving rejects it), but unsaved text in the preview can. A link opens
// in a new tab, like every other external link on the dashboard.
function renderLink(segment, key) {
  if (!isHttpsUrl(segment.url)) return `[${segment.text}](${segment.url})`;
  return (
    <a key={key} href={segment.url} target="_blank" rel="noopener noreferrer">
      {segment.text}
    </a>
  );
}

// The segments are read-only and in text order, so the index is a stable key.
function renderSegments(segments) {
  return segments.map((segment, index) => {
    if (segment.type === "text") return segment.text;
    if (segment.type === "link") return renderLink(segment, index);
    const children = renderSegments(segment.children);
    if (segment.type === "bold") return <b key={index}>{children}</b>;
    if (segment.type === "italic") return <i key={index}>{children}</i>;
    return (
      <b key={index}>
        <i>{children}</i>
      </b>
    );
  });
}

// className goes on every block. The blocks sit side by side, since a <ul> can't be inside a <p>, so
// a caller never wraps this in a <p> of its own.
export default function FormattedText({ text, className = "" }) {
  return parseParagraph(text).map((block, index) => {
    if (block.type === "list") {
      return (
        <ul key={index} className={`${styles.list} ${className}`}>
          {block.items.map((segments, itemIndex) => (
            <li key={itemIndex}>{renderSegments(segments)}</li>
          ))}
        </ul>
      );
    }
    return (
      // pre-line is functional: the contract keeps typed line breaks (docs/api.md).
      <p key={index} className={className} style={{ whiteSpace: "pre-line" }}>
        {renderSegments(block.segments)}
      </p>
    );
  });
}
