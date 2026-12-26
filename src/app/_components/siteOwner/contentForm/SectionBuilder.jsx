// SectionBuilder (site owner): creates a website's one section of an ability (its staff, its FAQs):
// where it goes, then its items, all saved with one Submit. StaffBuilder and FaqBuilder call it.

"use client";

import { useState } from "react";
import {
  FORM_TIMED_OUT_MESSAGE,
  useFormTimeout,
} from "../../../_hooks/useFormTimeout";
import { useObjectUrlCleanup } from "../../../_hooks/useObjectUrlCleanup";
import AbilityRequestDialog from "../abilities/AbilityRequestDialog";
import PostStepDialog from "./PostStepDialog";
import PublishDateField from "./PublishDateField";
import StatusSection from "./StatusSection";
import SubmitProgressDialog from "./SubmitProgressDialog";
import ToolbarRow from "./ToolbarRow";
import WebsiteSelect from "./WebsiteSelect";
import { serverErrorsFor } from "./ImageField";
import ConfirmDialog from "../../dialogs/ConfirmDialog";
import MessageDialog from "../../dialogs/MessageDialog";
import { abilityRequestCopy, findAbility } from "../../../_lib/abilities";
import { moveItem } from "../../../_lib/lists";
import { moveMenuItems } from "../../../_lib/moveMenuItems";
import { publishAtPayload } from "../../../_lib/publishAt";
import { withoutFieldErrors } from "../../../_lib/serverErrors";
import { isBlank, validatePublishAt } from "../../../_lib/validation";

import styles from "../../../_styling/postForm.module.css";
import toolbarStyles from "../../../_styling/postToolbar.module.css";

function noObjectUrls() {
  return [];
}

// websites: those with the ability and nothing in its section yet. kind: the ability's. copy: the
// section's own words. field: the items' list in the request ("profiles"), and in the backend's
// messages. Each item has a client-only key.
//
// itemName(item): its row in the list. itemObjectUrls(item): its picked files'.
// renderEditor({ item, isNew, canInsert, ability, fieldErrors, onChange, onServerFieldsChanged,
// onInsert, onCancel }): the item's own form; onChange takes an updater.
//
// publishDateNote: given when a draft can have a publish date. uploadItems({ websiteId, ability,
// items, onProgress }): given when items hold files; returns { items, error }, whatever uploaded
// already swapped in. onSubmit(payload) saves the section; onRequest(abilityId, requestNote) sends
// where it goes. onSuccess(unsentRequest) gets { abilityId, requestNote, error } when the section was
// saved but that message wasn't sent.
export default function SectionBuilder({
  websites,
  kind,
  copy,
  field,
  maxItems,
  emptyItem,
  itemIsValid,
  itemName,
  itemObjectUrls = noObjectUrls,
  toItemPayload,
  renderEditor,
  publishDateNote,
  uploadItems,
  onSubmit,
  onRequest,
  onSuccess,
  onClose,
}) {
  const [websiteId, setWebsiteId] = useState(
    websites.length === 1 ? websites[0].id : "",
  );
  // With more than one website, the first step picks it.
  const [choosingWebsite, setChoosingWebsite] = useState(websites.length > 1);
  // Where the section should go, held here until Submit, or null until its step is done.
  const [requestNote, setRequestNote] = useState(null);
  const [editingNote, setEditingNote] = useState(false);
  const [items, setItems] = useState([]);
  // The copy of the item open in its form, { item, isNew, changed }, or null on the list. The form
  // starts on the first item.
  const [editing, setEditing] = useState(newItem);
  // Whether the list has been reached: until then, cancelling the item cancels the section.
  const [listed, setListed] = useState(false);
  const [status, setStatus] = useState("published");
  const [publishDate, setPublishDate] = useState("");
  const [publishDateTouched, setPublishDateTouched] = useState(false);
  // The open "Are you sure…?", ConfirmDialog's props, or null.
  const [confirming, setConfirming] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [timedOut, setTimedOut] = useState(false);

  const shown = editing ? [...items, editing.item] : items;
  const releaseAll = useObjectUrlCleanup(shown.flatMap(itemObjectUrls));
  useFormTimeout(() => {
    releaseAll();
    setItems([]);
    setEditing(null);
    setTimedOut(true);
  });

  const website = websites.find((item) => item.id === websiteId);
  const ability = website && findAbility(website, kind);
  // A section whose items were all deleted keeps its place, so it isn't asked for again.
  const needsPlacement = ability?.placement === null;
  const askingPlacement = needsPlacement && requestNote === null;
  const publishAtError =
    publishDateNote && status === "draft" && validatePublishAt(publishDate);
  const canSubmit = items.length > 0 && !publishAtError && !submitting;
  const fieldErrors = serverError?.fields ?? {};
  const isFull = items.length >= maxItems;

  function newItem() {
    return { item: emptyItem(), isNew: true, changed: false };
  }

  function dropServerErrors(matches) {
    setServerError((current) => withoutFieldErrors(current, matches));
  }

  // Moving or deleting an item shifts the places the backend's messages name, so they are dropped
  // rather than shown on the wrong item.
  function dropItemErrors() {
    dropServerErrors((path) => path === field || path.startsWith(`${field}.`));
  }

  // --- Cancelling -----------------------------------------------------------------------------

  // Leaves the whole form, asking first once anything is entered: nothing is saved before Submit.
  function cancelSection(noteTyped = false) {
    const nothingEntered =
      !noteTyped &&
      requestNote === null &&
      items.length === 0 &&
      !editing?.changed;
    if (nothingEntered) {
      onClose();
      return;
    }
    setConfirming({
      message: copy.cancelSection,
      confirmLabel: "Yes, cancel",
      cancelLabel: "Keep editing",
      onConfirm: onClose,
    });
  }

  // Leaves the open item's form for the list, asking first once anything in it changed.
  function cancelItem() {
    if (!listed) {
      cancelSection();
      return;
    }
    if (!editing.changed) {
      setEditing(null);
      return;
    }
    setConfirming({
      message: editing.isNew
        ? copy.cancelItem
        : "Are you sure you want to cancel your changes?",
      confirmLabel: editing.isNew ? "Yes, cancel" : "Discard changes",
      cancelLabel: "Keep editing",
      onConfirm: () => {
        setConfirming(null);
        setEditing(null);
      },
    });
  }

  // --- The items ------------------------------------------------------------------------------

  function changeItem(update) {
    setEditing((current) => ({
      ...current,
      item: update(current.item),
      changed: true,
    }));
  }

  // Puts the open item in the list: a new one last, an edited one back in its place.
  function insertItem() {
    const { item, isNew } = editing;
    setItems((current) =>
      isNew
        ? [...current, item]
        : current.map((other) => (other.key === item.key ? item : other)),
    );
    dropServerErrors((path) => path === field);
    setListed(true);
    setEditing(null);
  }

  function deleteItem(item) {
    setItems((current) => current.filter((other) => other.key !== item.key));
    dropItemErrors();
    setConfirming(null);
  }

  function itemMenu(item, index) {
    return [
      {
        label: "Edit",
        onClick: () => setEditing({ item, isNew: false, changed: false }),
      },
      ...moveMenuItems({
        name: itemName(item),
        index,
        count: items.length,
        onMove: (offset) => {
          setItems((current) => moveItem(current, index, offset));
          dropItemErrors();
        },
      }),
      {
        label: "Delete",
        onClick: () =>
          setConfirming({
            message: copy.deleteItem(itemName(item)),
            confirmLabel: "Delete",
            onConfirm: () => deleteItem(item),
          }),
      },
    ];
  }

  // --- Submit ---------------------------------------------------------------------------------

  // The items once their picked files are uploaded. What did upload is swapped into the form before
  // an upload error is thrown, so a retry uploads only the rest.
  async function uploadedItems() {
    if (!uploadItems) return items;
    const uploaded = await uploadItems({
      websiteId,
      ability,
      items,
      onProgress: setProgress,
    });
    setItems(uploaded.items);
    if (uploaded.error) throw uploaded.error;
    return uploaded.items;
  }

  // Sends where the section goes, once it is saved. A failure doesn't undo the save: it is handed to
  // the dashboard, whose request dialog asks again.
  async function sendRequest() {
    if (!needsPlacement) return undefined;
    try {
      await onRequest(ability.id, requestNote);
      return undefined;
    } catch (error) {
      return { abilityId: ability.id, requestNote, error };
    }
  }

  async function handleSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const saving = await uploadedItems();
      setProgress(copy.saving);
      await onSubmit({
        websiteId,
        status,
        ...(publishDateNote && publishAtPayload(status, publishDate)),
        [field]: saving.map(toItemPayload),
      });
    } catch (err) {
      // Nothing was saved, and everything entered stays.
      setServerError({ message: err.message, fields: err.fields });
      setProgress(null);
      setSubmitting(false);
      return;
    }
    onSuccess(await sendRequest());
  }

  // --- Rendering ------------------------------------------------------------------------------

  function renderWebsiteStep() {
    return (
      <PostStepDialog
        title="Choose the website"
        primaryLabel="Next"
        primaryDisabled={isBlank(websiteId)}
        onPrimary={() => setChoosingWebsite(false)}
        onCancel={onClose}
      >
        <WebsiteSelect
          id="section-website"
          websites={websites}
          value={websiteId}
          onChange={setWebsiteId}
        />
      </PostStepDialog>
    );
  }

  function renderEditingItem() {
    const { item, isNew, changed } = editing;
    const prefix = `${field}.${items.findIndex(({ key }) => key === item.key)}.`;
    return renderEditor({
      item,
      isNew,
      canInsert: itemIsValid(item) && changed,
      ability,
      // A new item has no backend messages of its own yet.
      fieldErrors: isNew ? {} : serverErrorsFor(fieldErrors, prefix),
      onChange: changeItem,
      onServerFieldsChanged: (matches) =>
        dropServerErrors(
          (path) =>
            path.startsWith(prefix) && matches(path.slice(prefix.length)),
        ),
      onInsert: insertItem,
      onCancel: cancelItem,
    });
  }

  function renderList() {
    return (
      <PostStepDialog
        title={copy.title}
        onCancel={() => cancelSection()}
        withCloseButton
      >
        <section
          aria-label={copy.sectionName}
          className={toolbarStyles.sectionList}
        >
          {needsPlacement && (
            <ul className={toolbarStyles.rows}>
              <ToolbarRow
                label="Placement"
                menuLabel="Actions for placement"
                items={[{ label: "Edit", onClick: () => setEditingNote(true) }]}
              >
                {requestNote}
              </ToolbarRow>
            </ul>
          )}
          <h3 className={toolbarStyles.separator}>{copy.listHeading}</h3>
          {fieldErrors[field] && (
            <p className="fieldError">{fieldErrors[field]}</p>
          )}
          <ul className={toolbarStyles.rows}>
            {items.map((item, index) => (
              <ToolbarRow
                key={item.key}
                menuLabel={`Actions for ${itemName(item)}`}
                items={itemMenu(item, index)}
                error={Object.values(
                  serverErrorsFor(fieldErrors, `${field}.${index}.`),
                ).join(" ")}
              >
                {itemName(item)}
              </ToolbarRow>
            ))}
          </ul>
          <div className={toolbarStyles.footer}>
            <div className={toolbarStyles.addItem}>
              <button
                type="button"
                disabled={isFull}
                onClick={() => setEditing(newItem())}
              >
                {copy.addItem}
              </button>
              {isFull && (
                <p className={styles.message}>
                  <i>*{copy.full}</i>
                </p>
              )}
            </div>
            <StatusSection
              help={copy.statusHelp}
              status={status}
              onChange={setStatus}
            >
              {publishDateNote && (
                <PublishDateField
                  publishDate={publishDate}
                  onChange={(date) => {
                    setPublishDate(date);
                    dropServerErrors((path) => path === "publishAt");
                  }}
                  onBlur={() => setPublishDateTouched(true)}
                  message={
                    (publishDateTouched && publishAtError) ||
                    fieldErrors.publishAt
                  }
                  note={publishDateNote}
                />
              )}
            </StatusSection>
            <button type="button" disabled={!canSubmit} onClick={handleSubmit}>
              Submit
            </button>
            {serverError?.message && <p>{serverError.message}</p>}
          </div>
        </section>
      </PostStepDialog>
    );
  }

  function renderStep() {
    if (choosingWebsite) return renderWebsiteStep();
    if (askingPlacement) {
      return (
        <AbilityRequestDialog
          {...abilityRequestCopy(website, kind)}
          submitLabel="Next"
          onSubmit={setRequestNote}
          onCancel={cancelSection}
        />
      );
    }
    return editing ? renderEditingItem() : renderList();
  }

  if (timedOut) {
    return <MessageDialog message={FORM_TIMED_OUT_MESSAGE} onClose={onClose} />;
  }

  return (
    <>
      {renderStep()}
      {editingNote && (
        <AbilityRequestDialog
          {...abilityRequestCopy(website, kind)}
          submitLabel="Save"
          initialNote={requestNote}
          onSubmit={setRequestNote}
          onSent={() => setEditingNote(false)}
          onCancel={() => setEditingNote(false)}
        />
      )}
      {confirming && (
        <ConfirmDialog {...confirming} onClose={() => setConfirming(null)} />
      )}
      {progress && <SubmitProgressDialog message={progress} />}
    </>
  );
}
