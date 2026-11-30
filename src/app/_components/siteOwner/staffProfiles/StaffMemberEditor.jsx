// StaffMemberEditor (site owner): one staff member's Name step and review view, with the dialogs
// for its fields, photo, links and portfolio. It is controlled: the member lives in the form that
// renders it (StaffBuilder or StaffProfileForm), which also owns saving it.

"use client";

import { useId, useState } from "react";
import PostStepDialog from "../contentForm/PostStepDialog";
import GalleryImageDialog from "../contentForm/GalleryImageDialog";
import MobileShapeDialog from "../contentForm/MobileShapeDialog";
import ImageField, { serverErrorsFor } from "../contentForm/ImageField";
import { releaseObjectUrl } from "../../../_lib/objectUrls";
import CropDialog from "../contentForm/CropDialog";
import CropPreview from "../contentForm/CropPreview";
import CharacterCount from "../../fields/CharacterCount";
import FieldLabel from "../../fields/FieldLabel";
import StaffProfilePreview from "./StaffProfilePreview";
import StaffProfileToolbar from "./StaffProfileToolbar";
import {
  isBlank,
  validateImage,
  validateLink,
  validateStaffProfile,
} from "../../../_lib/validation";
import { centredCrop, cropIssues, shapeOf } from "../../../_lib/crops";
import {
  EMPTY_IMAGE,
  moveItem,
  withMobileShape,
} from "../../../_lib/galleryImages";
import { FRAMES } from "../../../_lib/abilities";
import {
  FIELDS_BY_ROW,
  MAX_LINK_TEXT,
  STAFF_PROFILE_FIELDS,
} from "../../../_lib/staffProfileFields";

import styles from "../../../_styling/postForm.module.css";
import previewStyles from "../../../_styling/postPreview.module.css";
import profileStyles from "../../../_styling/staffProfile.module.css";

const EMPTY_PHOTO = {
  src: "",
  width: null,
  height: null,
  altText: "",
  crop: null,
};

// One of the member's own fields (STAFF_PROFILE_FIELDS): its label, help text and count, the input
// (a textarea for the bio), and its message.
function MemberField({ field, value, onChange, onBlur, message }) {
  const id = useId();
  const { label, max, note, multiline, type, placeholder } =
    STAFF_PROFILE_FIELDS[field];
  const inputProps = {
    id,
    maxLength: max,
    placeholder,
    "aria-describedby": max ? `${id}-count` : undefined,
    value,
    onChange: (e) => onChange(e.target.value),
    onBlur,
  };
  return (
    <>
      <FieldLabel
        htmlFor={id}
        label={label}
        note={note}
        count={
          max && <CharacterCount id={`${id}-count`} value={value} max={max} />
        }
      />
      {multiline ? (
        <textarea rows={6} {...inputProps} />
      ) : (
        <input type={type ?? "text"} {...inputProps} />
      )}
      {message && <p className="fieldError">{message}</p>}
    </>
  );
}

// title: the review view's; frame: the website's FRAMES key, the photo's shape; fieldErrors: this
// member's backend messages by path within it (name, links.0.url, portfolio.2.caption…), and
// onServerFieldsChanged(matches) drops those the site owner has since changed. onCancel: the X or
// Esc on the review view, and Cancel on the Name step unless onNameCancel is given. children: the
// review view's footer.
export default function StaffMemberEditor({
  title,
  frame,
  member,
  onChange,
  startAtName = false,
  fieldErrors,
  onServerFieldsChanged,
  onCancel,
  onNameCancel,
  children,
}) {
  const linkTextId = useId();
  const linkUrlId = useId();
  const [step, setStep] = useState(startAtName ? "name" : "review");
  // The dialog adding or editing one part of the member, or null: { row, values } (one of its own
  // rows, the name or FIELDS_BY_ROW's, with its fields' values), { link },
  // { photo }, { image } or { mobileShape }. It holds the working copy until Save / Insert.
  const [editing, setEditing] = useState(null);
  const [croppingPhoto, setCroppingPhoto] = useState(false);
  // Fields left at least once; only their messages are shown.
  const [touched, setTouched] = useState({});

  const { portfolio } = member;
  const frameShape = FRAMES[frame];
  const errors = validateStaffProfile(member);
  const crops = cropIssues(portfolio);
  const firstMobileCrop = portfolio.find(
    (image) => image.mobileCrop,
  )?.mobileCrop;
  const mobileShape = firstMobileCrop ? shapeOf(firstMobileCrop) : null;

  function touch(field) {
    setTouched((current) => ({ ...current, [field]: true }));
  }

  // A field's message: the form's own once the field has been left, otherwise the backend's.
  function messageFor(field, ownErrors = errors) {
    if (touched[field] && ownErrors[field]) return ownErrors[field];
    return fieldErrors[field];
  }

  // Adding, moving or deleting an image or link shifts the indices of the backend's messages on
  // that list, so they are dropped rather than shown on the wrong item, with the list's own.
  function dropListErrors(list) {
    onServerFieldsChanged((path) =>
      new RegExp(`^${list}(\\.\\d+\\.|\\.\\d+$|$)`).test(path),
    );
  }

  // Lets go of a dialog's picked file once the member doesn't show it (a new image or photo, or a
  // file picked to replace one): nothing else would. The form lets go of the member's own.
  function releaseDraftOnly(src) {
    const shown = [member.photo, ...portfolio].some(
      (image) => image?.src === src,
    );
    if (!shown) releaseObjectUrl(src);
  }

  function cancelEditing() {
    const draft = editing.photo ?? editing.image;
    if (draft) releaseDraftOnly(draft.src);
    setEditing(null);
  }

  // --- The member's own fields ----------------------------------------------------------------

  // Opens a row's dialog on a copy of its fields' values (the email with its email text).
  function editRow(row) {
    const fields = FIELDS_BY_ROW[row] ?? [row];
    setEditing({
      row,
      values: Object.fromEntries(fields.map((field) => [field, member[field]])),
    });
  }

  function saveRow() {
    const { values } = editing;
    onChange((current) => ({ ...current, ...values }));
    onServerFieldsChanged((path) => path in values);
    setEditing(null);
  }

  function deleteRow(row) {
    const fields = FIELDS_BY_ROW[row];
    onChange((current) => ({
      ...current,
      ...Object.fromEntries(fields.map((field) => [field, ""])),
    }));
    onServerFieldsChanged((path) => fields.includes(path));
  }

  // --- Links ----------------------------------------------------------------------------------

  function saveLink() {
    const { link } = editing;
    const index = member.links.findIndex((item) => item.key === link.key);
    onChange((current) => ({
      ...current,
      links:
        index === -1
          ? [...current.links, link]
          : current.links.map((item) => (item.key === link.key ? link : item)),
    }));
    if (index === -1) dropListErrors("links");
    else onServerFieldsChanged((path) => path.startsWith(`links.${index}.`));
    setEditing(null);
  }

  function moveLink(index, offset) {
    onChange((current) => ({
      ...current,
      links: moveItem(current.links, index, offset),
    }));
    dropListErrors("links");
  }

  function deleteLink(link) {
    onChange((current) => ({
      ...current,
      links: current.links.filter((item) => item.key !== link.key),
    }));
    dropListErrors("links");
  }

  // --- The photo ------------------------------------------------------------------------------

  // A newly picked file starts on the largest crop of the frame's shape, centred, so the site owner
  // only crops it again to move it.
  function patchPhoto(changes) {
    if (changes.src) releaseDraftOnly(editing.photo.src);
    const crop = changes.src
      ? { crop: centredCrop(changes, frameShape.aspect) }
      : {};
    setEditing((current) => ({
      photo: { ...current.photo, ...changes, ...crop },
    }));
  }

  function savePhoto() {
    const { photo } = editing;
    onChange((current) => ({ ...current, photo }));
    onServerFieldsChanged(
      (path) => path === "photo" || path.startsWith("photo."),
    );
    setEditing(null);
  }

  function deletePhoto() {
    onChange((current) => ({ ...current, photo: null }));
    onServerFieldsChanged(
      (path) => path === "photo" || path.startsWith("photo."),
    );
  }

  // --- The portfolio --------------------------------------------------------------------------

  // A newer pick clears both crops: they were drawn on the image it replaces.
  function patchImage(changes) {
    if (changes.src) releaseDraftOnly(editing.image.src);
    const cropReset = changes.src
      ? { thumbnailCrop: null, mobileCrop: null }
      : {};
    setEditing((current) => ({
      image: { ...current.image, ...changes, ...cropReset },
    }));
  }

  function insertImage() {
    const { image } = editing;
    const index = portfolio.findIndex((item) => item.key === image.key);
    onChange((current) => ({
      ...current,
      portfolio:
        index === -1
          ? [...current.portfolio, image]
          : current.portfolio.map((item) =>
              item.key === image.key ? image : item,
            ),
    }));
    if (index === -1) dropListErrors("portfolio");
    else
      onServerFieldsChanged((path) => path.startsWith(`portfolio.${index}.`));
    setEditing(null);
  }

  function moveImage(index, offset) {
    onChange((current) => ({
      ...current,
      portfolio: moveItem(current.portfolio, index, offset),
    }));
    dropListErrors("portfolio");
  }

  function deleteImage(image) {
    onChange((current) => ({
      ...current,
      portfolio: current.portfolio.filter((item) => item.key !== image.key),
    }));
    dropListErrors("portfolio");
  }

  function saveMobileShape() {
    const { aspect } = editing.mobileShape;
    onChange((current) => ({
      ...current,
      portfolio: withMobileShape(current.portfolio, aspect),
    }));
    dropListErrors("portfolio");
    setEditing(null);
  }

  // --- Rendering ------------------------------------------------------------------------------

  function renderNameStep() {
    return (
      <PostStepDialog
        title="Add a staff member"
        primaryLabel="Next"
        primaryDisabled={Boolean(errors.name)}
        onPrimary={() => setStep("review")}
        onCancel={onNameCancel ?? onCancel}
      >
        <MemberField
          field="name"
          value={member.name}
          onChange={(name) => onChange((current) => ({ ...current, name }))}
          onBlur={() => touch("name")}
          message={messageFor("name")}
        />
      </PostStepDialog>
    );
  }

  function renderReview() {
    return (
      <PostStepDialog
        title={title}
        className={previewStyles.reviewDialog}
        onCancel={onCancel}
        withCloseButton
      >
        <div className={previewStyles.reviewLayout}>
          <div
            className={`${previewStyles.previewColumn} ${previewStyles.noAddColumn}`}
          >
            <StaffProfilePreview member={member} />
          </div>
          <StaffProfileToolbar
            member={member}
            fieldErrors={fieldErrors}
            cropIssues={crops}
            mobileShape={mobileShape}
            onEditField={editRow}
            onDeleteField={deleteRow}
            onEditPhoto={() =>
              setEditing({ photo: { ...(member.photo ?? EMPTY_PHOTO) } })
            }
            onDeletePhoto={deletePhoto}
            onAddLink={() =>
              setEditing({
                link: { key: crypto.randomUUID(), text: "", url: "" },
              })
            }
            onEditLink={(link) => setEditing({ link: { ...link } })}
            onMoveLink={moveLink}
            onDeleteLink={deleteLink}
            onAddImage={() =>
              setEditing({
                image: { ...EMPTY_IMAGE, key: crypto.randomUUID() },
              })
            }
            onEditImage={(image) => setEditing({ image: { ...image } })}
            onMoveImage={moveImage}
            onDeleteImage={deleteImage}
            onEditMobileShape={() => setEditing({ mobileShape })}
          >
            {children}
          </StaffProfileToolbar>
        </div>
      </PostStepDialog>
    );
  }

  // One of the member's own rows: Add while it is empty, Edit once it has a value. The email's
  // dialog also holds its email text.
  function renderRowDialog() {
    const { row, values } = editing;
    const fields = Object.keys(values);
    const ownErrors = validateStaffProfile({ ...member, ...values });
    const verb = isBlank(member[row]) ? "Add" : "Edit";
    return (
      <PostStepDialog
        title={`${verb} ${STAFF_PROFILE_FIELDS[row].name}`}
        primaryLabel="Save"
        primaryDisabled={fields.some((field) => ownErrors[field])}
        onPrimary={saveRow}
        onCancel={cancelEditing}
      >
        {fields.map((field) => (
          <MemberField
            key={field}
            field={field}
            value={values[field]}
            onChange={(next) =>
              setEditing({ row, values: { ...values, [field]: next } })
            }
            onBlur={() => touch(field)}
            message={messageFor(field, ownErrors)}
          />
        ))}
      </PostStepDialog>
    );
  }

  function renderLinkDialog() {
    const { link } = editing;
    const index = member.links.findIndex((item) => item.key === link.key);
    const ownErrors = validateLink(link);
    const serverErrors =
      index === -1 ? {} : serverErrorsFor(fieldErrors, `links.${index}.`);
    const patch = (changes) =>
      setEditing((current) => ({ link: { ...current.link, ...changes } }));
    const messageOf = (field) =>
      (touched[`link.${field}`] && ownErrors[field]) || serverErrors[field];
    return (
      <PostStepDialog
        title={index === -1 ? "Add a link" : "Edit link"}
        note="A social profile, a booking page or a personal website."
        primaryLabel="Save"
        primaryDisabled={Object.keys(ownErrors).length > 0}
        onPrimary={saveLink}
        onCancel={cancelEditing}
      >
        <FieldLabel
          htmlFor={linkTextId}
          label="Link text"
          count={
            <CharacterCount
              id={`${linkTextId}-count`}
              value={link.text}
              max={MAX_LINK_TEXT}
            />
          }
        />
        <input
          id={linkTextId}
          type="text"
          maxLength={MAX_LINK_TEXT}
          aria-describedby={`${linkTextId}-count`}
          value={link.text}
          onChange={(e) => patch({ text: e.target.value })}
          onBlur={() => touch("link.text")}
          className={styles.input}
        />
        {messageOf("text") && <p className="fieldError">{messageOf("text")}</p>}
        <label htmlFor={linkUrlId}>Link URL</label>
        <input
          id={linkUrlId}
          type="url"
          placeholder="https://"
          value={link.url}
          onChange={(e) => patch({ url: e.target.value })}
          onBlur={() => touch("link.url")}
          className={styles.input}
        />
        {messageOf("url") && <p className="fieldError">{messageOf("url")}</p>}
      </PostStepDialog>
    );
  }

  function renderPhotoDialog() {
    const { photo } = editing;
    const serverErrors = serverErrorsFor(fieldErrors, "photo.");
    const hasImage = !isBlank(photo.src);
    return (
      <PostStepDialog
        title={member.photo ? "Edit main photo" : "Add a main photo"}
        note={`Your website shows every staff photo in one shape: ${frameShape.label.toLowerCase()}.`}
        primaryLabel="Save"
        primaryDisabled={
          Object.keys(validateImage(photo)).length > 0 || !photo.crop
        }
        onPrimary={savePhoto}
        onCancel={cancelEditing}
      >
        <ImageField
          value={photo}
          onPatch={patchPhoto}
          serverErrors={serverErrors}
        />
        {hasImage && photo.crop && (
          <div className={profileStyles.photoCrop}>
            <CropPreview
              src={photo.src}
              width={photo.width}
              height={photo.height}
              crop={photo.crop}
              alt="Photo crop"
            />
            <button type="button" onClick={() => setCroppingPhoto(true)}>
              Edit crop
            </button>
          </div>
        )}
        {serverErrors.crop && <p className="fieldError">{serverErrors.crop}</p>}
        {croppingPhoto && (
          <CropDialog
            image={photo}
            initialCrop={photo.crop}
            frame={{
              aspect: frameShape.aspect,
              title: "Crop photo",
              note: "Drag and zoom to choose the part of this photo your website shows.",
            }}
            onSave={(crop) => {
              setEditing((current) => ({ photo: { ...current.photo, crop } }));
              setCroppingPhoto(false);
            }}
            onCancel={() => setCroppingPhoto(false)}
          />
        )}
      </PostStepDialog>
    );
  }

  function renderImageDialog() {
    const { image } = editing;
    const index = portfolio.findIndex((item) => item.key === image.key);
    return (
      <GalleryImageDialog
        title={index === -1 ? "Add an image" : "Edit image"}
        image={image}
        images={portfolio}
        serverErrors={
          index === -1
            ? {}
            : serverErrorsFor(fieldErrors, `portfolio.${index}.`)
        }
        onPatch={patchImage}
        onInsert={insertImage}
        onCancel={cancelEditing}
      />
    );
  }

  return (
    <>
      {step === "name" && renderNameStep()}
      {step === "review" && renderReview()}
      {editing?.row && renderRowDialog()}
      {editing?.link && renderLinkDialog()}
      {editing?.photo && renderPhotoDialog()}
      {editing?.image && renderImageDialog()}
      {editing?.mobileShape && (
        <MobileShapeDialog
          value={editing.mobileShape}
          current={mobileShape}
          onChange={(shape) => setEditing({ mobileShape: shape })}
          onSave={saveMobileShape}
          onCancel={() => setEditing(null)}
        />
      )}
    </>
  );
}
