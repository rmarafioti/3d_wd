// ParagraphField: a formatted text field (a post paragraph, an update's body, a thread message): its
// format buttons, the textarea with its count, the Link panel and the list of the text's links.
"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import {
  MdDelete,
  MdEdit,
  MdFormatBold,
  MdFormatItalic,
  MdFormatListBulleted,
  MdLink,
} from "react-icons/md";
import LinkPanel from "./LinkPanel";
import CharacterCount from "../fields/CharacterCount";
import {
  formatRunAround,
  formatsAtCaret,
  isListAt,
  linkMarkup,
  linksInParagraph,
  listItemAt,
  NEXT_LIST_ITEM,
  toggleListLines,
} from "../../_lib/postFormatting";
import {
  formattedTextError,
  isBlank,
  validateParagraphLink,
} from "../../_lib/validation";
import { MAX_PARAGRAPH } from "../../_lib/postFields";

import styles from "../../_styling/postForm.module.css";

// The format buttons, each with its icon and Ctrl / Cmd shortcut key. Bold and Italic are bits of a
// format's level, its marker length: Bold is 2 (**), Italic is 1 (*), both together 3 (***). Link
// opens the Link panel. The List button sits between them, with no shortcut.
const TEXT_BUTTONS = [
  { type: "bold", label: "Bold", bit: 2, Icon: MdFormatBold, key: "b" },
  { type: "italic", label: "Italic", bit: 1, Icon: MdFormatItalic, key: "i" },
];
const LINK_BUTTON = { type: "link", label: "Link", Icon: MdLink, key: "k" };
const SHORTCUT_BUTTONS = [...TEXT_BUTTONS, LINK_BUTTON];

function markersOf(level) {
  return "*".repeat(level);
}

// The textarea's selection as it is, as { start, end }.
function selectionOf({ selectionStart, selectionEnd }) {
  return { start: selectionStart, end: selectionEnd };
}

// The part of a selection the Bold, Italic and Link buttons act on, as { start, end }: the
// highlighted words with spaces at either end left outside (bold and italic don't apply to words
// that start or end with a space), or start === end for the cursor alone. A highlight of only
// spaces counts as the cursor at its end. Null when the highlight runs over a line break, since
// formatting never crosses one.
function formatSelection(text, { start, end }) {
  const selected = text.slice(start, end);
  const trimmed = selected.trim();
  if (trimmed === "") return { start: end, end };
  if (trimmed.includes("\n")) return null;
  const wordsStart = start + (selected.length - selected.trimStart().length);
  return { start: wordsStart, end: wordsStart + trimmed.length };
}

// What the selection or cursor is already in: { level, run }. level is the run's (0 when there
// is none), so Bold is on when it has the 2 bit and Italic when it has the 1 bit.
function formatStateAt(text, { start, end }) {
  if (start === end) {
    // Just outside a run (run.edge), typing is plain, so its buttons aren't on there.
    const { run } = formatsAtCaret(text, start);
    return { level: run && !run.edge ? run.level : 0, run };
  }
  const run = formatRunAround(text, start, end);
  return { level: run?.level ?? 0, run };
}

// Whether the selection or cursor touches a link: the cursor inside its markup (its own bold
// markers included), or a highlight over any part of it. The toolbar never formats a link; its
// look is set in its Link panel.
function touchesLink(links, { start, end }) {
  return links.some(({ ownOuterStart, ownOuterEnd }) => {
    if (start === end) return ownOuterStart < start && start < ownOuterEnd;
    return start < ownOuterEnd && end > ownOuterStart;
  });
}

// label, note and max default to a post paragraph's; an update's body and a thread message pass
// their own (docs/api.md → Validation rules).
export default function ParagraphField({
  name,
  value,
  onChange,
  serverError,
  label = "Paragraph",
  note = "Line breaks you add will show on your website.",
  max = MAX_PARAGRAPH,
}) {
  const id = useId();
  const textareaRef = useRef(null);
  // Until the user first clicks into the paragraph, the buttons act at the end of its text.
  const hasFocused = useRef(false);
  // The selection (and the textarea's scroll) to restore once the text a button changed has
  // rendered, and a count that each button change bumps so the restore runs even when the text
  // itself didn't change.
  const pendingSelection = useRef(null);
  const [restoreCount, setRestoreCount] = useState(0);
  const [touched, setTouched] = useState(false);
  // The textarea's selection. The List button acts on its lines, the others on formatSelection.
  const [selection, setSelection] = useState(() => ({
    start: value.text.length,
    end: value.text.length,
  }));
  // The open Link panel, or null: { mode: "add", start, end, text, textLocked, aroundLevel } to
  // add a link at a selection, or { mode: "edit", index } to edit one from the links list.
  const [linkPanel, setLinkPanel] = useState(null);
  // Whether the links list disclosure is open. Closed to start with, and again after a delete.
  const [linksOpen, setLinksOpen] = useState(false);

  const error = formattedTextError(value.text, label, max);
  // The text's own message (a bad link, too long) shows as soon as it applies, since the buttons
  // change the text without leaving the field; "{label} is required." waits until it is left.
  const showError = touched || !isBlank(value.text);
  const message = showError && error ? error : serverError;
  // Read from the text on every render, so the list matches what is typed, hand-typed links too.
  const links = linksInParagraph(value.text);
  // Null for a highlight over a line break, which disables Bold, Italic and Link.
  const formatRange = formatSelection(value.text, selection);
  const formatState = formatRange && formatStateAt(value.text, formatRange);
  const buttonsDisabled = !formatRange || touchesLink(links, formatRange);
  const inList = isListAt(value.text, selection.start, selection.end);

  // After a button changes the text, focus returns to the textarea with the new selection. It
  // follows restoreCount, not the text: moving the cursor back into a run leaves the text as it
  // was and only moves the cursor. Setting a textarea's value scrolls it to its last line, and
  // setSelectionRange doesn't scroll back, so its scroll is put back too, keeping the words the
  // button changed in view.
  useLayoutEffect(() => {
    if (!pendingSelection.current) return;
    const { start, end, scrollTop } = pendingSelection.current;
    pendingSelection.current = null;
    const textarea = textareaRef.current;
    textarea.focus({ preventScroll: true });
    textarea.setSelectionRange(start, end);
    textarea.scrollTop = scrollTop;
    setSelection(selectionOf(textarea));
  }, [restoreCount]);

  // The selection as it is now, read at the moment a button or shortcut acts, in case it moved
  // without an event the state saw.
  function currentSelection() {
    if (!hasFocused.current) {
      return { start: value.text.length, end: value.text.length };
    }
    return selectionOf(textareaRef.current);
  }

  function handleSelectionChange() {
    setSelection(selectionOf(textareaRef.current));
  }

  // Typing closes the Link panel, so the place it would write to is never stale. The selection
  // is read from the change itself: otherwise, for one render, the cursor from before a deleted
  // letter could sit between two closing markers and read as an empty italic.
  function handleTextChange(event) {
    setLinkPanel(null);
    setSelection(selectionOf(event.target));
    onChange({ text: event.target.value });
  }

  // Return in a list item starts the next one; in an empty item it takes the marker off instead,
  // which ends the list, as the List button does. execCommand makes the change as the user would, so
  // undo and the character limit work; if the browser refuses it, Return adds its plain line break.
  function handleReturn(event) {
    const textarea = event.target;
    const { value: text, selectionStart, selectionEnd } = textarea;
    // Return also confirms a word in some keyboards (Japanese, Chinese), which adds no line.
    if (event.nativeEvent.isComposing) return;
    const item = listItemAt(text, selectionStart);
    if (!item) return;
    const endsList = item.isEmpty && selectionStart === selectionEnd;
    if (endsList) textarea.setSelectionRange(item.start, item.end);
    const isChanged = endsList
      ? document.execCommand("delete")
      : document.execCommand("insertText", false, NEXT_LIST_ITEM);
    if (!isChanged) return;
    event.preventDefault();
    // Chrome doesn't scroll to a change made this way, so the last line could be out of view.
    if (selectionEnd === text.length)
      textarea.scrollTop = textarea.scrollHeight;
  }

  // Return continues a list; Ctrl / Cmd + B, I or K presses that format's button.
  function handleKeyDown(event) {
    if (event.key === "Enter") {
      handleReturn(event);
      return;
    }
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const button = SHORTCUT_BUTTONS.find(
      (format) => format.key === event.key.toLowerCase(),
    );
    if (!button) return;
    event.preventDefault();
    handleFormatClick(button);
  }

  // Replaces text[start, end) with `replacement`, then selects [selectStart, selectEnd). Any
  // change to the text closes the Link panel, as typing does.
  function replaceText(start, end, replacement, selectStart, selectEnd) {
    const { text } = value;
    pendingSelection.current = {
      start: selectStart,
      end: selectEnd,
      scrollTop: textareaRef.current.scrollTop,
    };
    setRestoreCount((count) => count + 1);
    setLinkPanel(null);
    onChange({ text: text.slice(0, start) + replacement + text.slice(end) });
  }

  // Bold or Italic with words highlighted: switch the button's bit of the run around them,
  // keeping the words selected.
  function toggleOnWords({ run }, bit, { start, end }) {
    if (!run) {
      const words = value.text.slice(start, end);
      const marker = markersOf(bit);
      replaceText(start, end, marker + words + marker, start + bit, end + bit);
      return;
    }
    const level = run.level ^ bit;
    const words = value.text.slice(run.innerStart, run.innerEnd);
    const marker = markersOf(level);
    replaceText(
      run.outerStart,
      run.outerEnd,
      marker + words + marker,
      run.outerStart + level,
      run.outerStart + level + words.length,
    );
  }

  // Bold or Italic with only the cursor. Away from any run it puts an empty pair of markers there,
  // with the cursor between them, so what is typed next is formatted. With the cursor touching a
  // run, the click always acts on that run, never adds new markers beside it.
  function toggleAtCaret({ run }, bit, caret) {
    if (!run) {
      // Against stars that aren't a run the editor recognises (** word**|), adding more would
      // only pile them up; new markers start once a space or letter separates the cursor.
      if (value.text[caret - 1] === "*" || value.text[caret] === "*") return;
      const marker = markersOf(bit);
      replaceText(caret, caret, marker + marker, caret + bit, caret + bit);
      return;
    }
    // In the markers, or just outside them: back into the words, with nothing changed.
    if (caret < run.innerStart || caret > run.innerEnd) {
      const inside = caret > run.innerEnd ? run.innerEnd : run.innerStart;
      replaceText(caret, caret, "", inside, inside);
      return;
    }
    // In the words (or an empty pair): switch this button's bit for the whole run. With no bit
    // left the markers go. The cursor keeps its place in the words.
    const level = run.level ^ bit;
    const words = value.text.slice(run.innerStart, run.innerEnd);
    const marker = markersOf(level);
    const moved = run.outerStart + level + (caret - run.innerStart);
    replaceText(
      run.outerStart,
      run.outerEnd,
      marker + words + marker,
      moved,
      moved,
    );
  }

  // Link: closes the Add panel if it is open, otherwise opens it at the selection. A link added
  // inside bold or italic words takes that look on (aroundLevel).
  function handleLinkClick({ start, end }) {
    if (linkPanel?.mode === "add") {
      setLinkPanel(null);
      return;
    }
    const { level } = formatStateAt(value.text, { start, end: start });
    setLinkPanel({
      mode: "add",
      start,
      end,
      text: value.text.slice(start, end),
      textLocked: start !== end,
      aroundLevel: level,
    });
  }

  // A format button or its shortcut.
  function handleFormatClick(button) {
    const current = formatSelection(value.text, currentSelection());
    if (!current || touchesLink(links, current)) return;
    if (button.type === "link") {
      handleLinkClick(current);
      return;
    }
    const state = formatStateAt(value.text, current);
    if (current.start === current.end) {
      toggleAtCaret(state, button.bit, current.start);
    } else {
      toggleOnWords(state, button.bit, current);
    }
  }

  // List: marks the lines the selection touches as list items, or unmarks them. It only changes the
  // starts of lines, so it works over several lines and with the cursor in a link.
  function handleListClick() {
    const { start, end } = currentSelection();
    const edit = toggleListLines(value.text, start, end);
    replaceText(edit.from, edit.to, edit.replacement, edit.start, edit.end);
  }

  function addLink(link) {
    const { start, end } = linkPanel;
    const markup = linkMarkup(link);
    replaceText(
      start,
      end,
      markup,
      start + markup.length,
      start + markup.length,
    );
  }

  // Rewrites one link, together with its own bold / italic markers.
  function updateLink(index, link) {
    const { ownOuterStart, ownOuterEnd } = links[index];
    const markup = linkMarkup(link);
    const after = ownOuterStart + markup.length;
    replaceText(ownOuterStart, ownOuterEnd, markup, after, after);
  }

  // Edit on a link's row opens its panel, or closes it if it is that row's panel already open.
  function toggleEdit(index) {
    const isOpen = linkPanel?.mode === "edit" && linkPanel.index === index;
    setLinkPanel(isOpen ? null : { mode: "edit", index });
  }

  // Removes a link but keeps its words, and any bold / italic of its own around them. The list
  // closes again afterwards.
  function deleteLink(index) {
    setLinksOpen(false);
    const { outerStart, outerEnd, text } = links[index];
    replaceText(
      outerStart,
      outerEnd,
      text,
      outerStart,
      outerStart + text.length,
    );
  }

  function renderFormatButton(button) {
    const { type, label, Icon, key } = button;
    return (
      <button
        key={type}
        type="button"
        aria-label={`${label} text in ${name}`}
        aria-keyshortcuts={`Control+${key.toUpperCase()} Meta+${key.toUpperCase()}`}
        // Pressed while the cursor or highlighted words have this format, and Link while its Add
        // panel is open.
        aria-pressed={
          type === "link"
            ? linkPanel?.mode === "add"
            : Boolean(formatState && formatState.level & button.bit)
        }
        title={`${label} (Ctrl+${key.toUpperCase()} or ⌘${key.toUpperCase()})`}
        disabled={buttonsDisabled}
        onClick={() => handleFormatClick(button)}
        className={styles.formatButton}
      >
        <Icon aria-hidden="true" />
      </button>
    );
  }

  return (
    <>
      <label htmlFor={id}>{label}</label>
      <p className={styles.message}>
        <i>*{note}</i>
      </p>
      <div className={styles.formatButtons}>
        {TEXT_BUTTONS.map(renderFormatButton)}
        <button
          type="button"
          aria-label={`Bulleted list in ${name}`}
          // Pressed while every line the cursor or highlight touches is a list item.
          aria-pressed={inList}
          title="Bulleted list"
          onClick={handleListClick}
          className={styles.formatButton}
        >
          <MdFormatListBulleted aria-hidden="true" />
        </button>
        {renderFormatButton(LINK_BUTTON)}
        {/* At the row's far end, so the count sits right above the textarea. */}
        <CharacterCount id={`${id}-count`} value={value.text} max={max} />
      </div>
      {linkPanel?.mode === "add" && (
        <LinkPanel
          mode="add"
          // Links are bold by default.
          initial={{ text: linkPanel.text, url: "", level: 2 }}
          textLocked={linkPanel.textLocked}
          aroundLevel={linkPanel.aroundLevel}
          onSave={addLink}
          onCancel={() => setLinkPanel(null)}
        />
      )}
      <textarea
        ref={textareaRef}
        id={id}
        maxLength={max}
        aria-describedby={`${id}-count`}
        value={value.text}
        onChange={handleTextChange}
        onFocus={() => {
          hasFocused.current = true;
        }}
        onSelect={handleSelectionChange}
        onKeyUp={handleSelectionChange}
        onMouseUp={handleSelectionChange}
        onKeyDown={handleKeyDown}
        onBlur={() => setTouched(true)}
      />
      {message && <p className="fieldError">{message}</p>}

      {links.length > 0 && (
        // A disclosure, closed to start with, so the links stay out of the way until wanted.
        <details
          open={linksOpen}
          onToggle={(event) => setLinksOpen(event.currentTarget.open)}
          className={styles.linksList}
        >
          <summary className={styles.linksHeader}>
            Links in this paragraph
          </summary>
          <ul>
            {links.map((link, index) => {
              const linkError = Object.values(
                validateParagraphLink({ linkText: link.text, url: link.url }),
              )[0];
              return (
                <li key={link.outerStart} className={styles.linkRow}>
                  {/* The link on the left, its edit and delete icons on the right. */}
                  <div className={styles.linkSummary}>
                    <div className={styles.linkDetails}>
                      <p>{link.text}</p>
                      <p className={styles.message}>{link.url}</p>
                    </div>
                    <div className={styles.linkActions}>
                      <button
                        type="button"
                        aria-label={`Edit link ${index + 1} in ${name}`}
                        title="Edit link"
                        // Pressed while this link's panel is open; a click then closes it.
                        aria-pressed={
                          linkPanel?.mode === "edit" &&
                          linkPanel.index === index
                        }
                        onClick={() => toggleEdit(index)}
                        className={styles.formatButton}
                      >
                        <MdEdit aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete link ${index + 1} in ${name}`}
                        title="Delete link"
                        onClick={() => deleteLink(index)}
                        className={styles.formatButton}
                      >
                        <MdDelete aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {linkError && <p className="fieldError">{linkError}</p>}
                  {linkPanel?.mode === "edit" && linkPanel.index === index && (
                    <LinkPanel
                      mode="edit"
                      initial={{
                        text: link.text,
                        url: link.url,
                        level: link.ownLevel,
                      }}
                      textLocked={false}
                      aroundLevel={link.aroundLevel}
                      onSave={(updated) => updateLink(index, updated)}
                      onCancel={() => setLinkPanel(null)}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </>
  );
}
