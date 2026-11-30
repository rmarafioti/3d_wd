// StaffProfileToolbar (site owner): the review view's list of one staff member's name, main photo,
// fields, links and portfolio, each with a ⋮ menu and an "add ?" pill on what can still be added;
// it holds no member state, calling back to StaffMemberEditor.

"use client";

import { GoChevronDown, GoChevronUp } from "react-icons/go";
import ToolbarRow from "../contentForm/ToolbarRow";
import ImageListRows, { addPill } from "../contentForm/ImageListRows";
import CropPreview from "../contentForm/CropPreview";
import { serverErrorsFor } from "../contentForm/ImageField";
import { isBlank } from "../../../_lib/validation";
import {
  EMAIL_TEXT_DEFAULT,
  MAX_LINKS,
  MAX_PORTFOLIO_IMAGES,
  OPTIONAL_STAFF_PROFILE_FIELDS,
  STAFF_PROFILE_FIELDS,
} from "../../../_lib/staffProfileFields";

import styles from "../../../_styling/postToolbar.module.css";
import profileStyles from "../../../_styling/staffProfile.module.css";

// The words an email link shows: the site owner's, or the default while blank.
function linkText(emailText) {
  return isBlank(emailText) ? EMAIL_TEXT_DEFAULT : emailText.trim();
}

export default function StaffProfileToolbar({
  member,
  fieldErrors,
  cropIssues,
  mobileShape,
  onEditField,
  onDeleteField,
  onEditPhoto,
  onDeletePhoto,
  onAddLink,
  onEditLink,
  onMoveLink,
  onDeleteLink,
  onAddImage,
  onEditImage,
  onMoveImage,
  onDeleteImage,
  onEditMobileShape,
  children,
}) {
  const { photo, links } = member;
  const photoErrors = Object.values(serverErrorsFor(fieldErrors, "photo."));
  if (fieldErrors.photo) photoErrors.unshift(fieldErrors.photo);

  function linkItems(link, index) {
    const name = `link ${index + 1}`;
    const items = [{ label: "Edit", onClick: () => onEditLink(link) }];
    if (index > 0) {
      items.push({
        label: `Move ${name} up`,
        title: "Move up",
        Icon: GoChevronUp,
        keepOpen: true,
        onClick: () => onMoveLink(index, -1),
      });
    }
    if (index < links.length - 1) {
      items.push({
        label: `Move ${name} down`,
        title: "Move down",
        Icon: GoChevronDown,
        keepOpen: true,
        onClick: () => onMoveLink(index, 1),
      });
    }
    items.push({ label: "Delete", onClick: () => onDeleteLink(link) });
    return items;
  }

  return (
    <section aria-label="Staff profile contents" className={styles.toolbar}>
      {/* No gap under it: the Portfolio row follows as the next row. */}
      <ul className={`${styles.rows} ${styles.joinedRows}`}>
        <ToolbarRow
          label={STAFF_PROFILE_FIELDS.name.label}
          menuLabel="Actions for name"
          items={[{ label: "Edit", onClick: () => onEditField("name") }]}
          error={fieldErrors.name}
        >
          {member.name.trim()}
        </ToolbarRow>
        <ToolbarRow
          pill={photo ? undefined : "add ?"}
          menuLabel="Actions for main photo"
          items={
            photo
              ? [
                  { label: "Edit", onClick: onEditPhoto },
                  { label: "Delete", onClick: onDeletePhoto },
                ]
              : [{ label: "Add", onClick: onEditPhoto }]
          }
          error={photoErrors.join(" ")}
        >
          <b>Main photo</b>
          {/* The photo in its frame, under its name, so it is told apart at a glance; alt="" since
              the row names it. */}
          {photo && (
            <span className={profileStyles.rowPhoto}>
              <CropPreview
                src={photo.src}
                width={photo.width}
                height={photo.height}
                crop={photo.crop}
                alt=""
              />
            </span>
          )}
        </ToolbarRow>
        {OPTIONAL_STAFF_PROFILE_FIELDS.map((field) => {
          const { label, name } = STAFF_PROFILE_FIELDS[field];
          const isEmpty = isBlank(member[field]);
          const items = isEmpty
            ? [{ label: "Add", onClick: () => onEditField(field) }]
            : [
                { label: "Edit", onClick: () => onEditField(field) },
                { label: "Delete", onClick: () => onDeleteField(field) },
              ];
          return (
            <ToolbarRow
              key={field}
              label={isEmpty ? undefined : label}
              pill={isEmpty ? "add ?" : undefined}
              menuLabel={`Actions for ${name}`}
              items={items}
              // The email's row also carries its email text's message.
              error={
                field === "email"
                  ? (fieldErrors.email ?? fieldErrors.emailText)
                  : fieldErrors[field]
              }
            >
              {isEmpty ? <b>{label}</b> : member[field].trim()}
              {/* The email's link shows these words on the website. */}
              {field === "email" && !isEmpty && (
                <> ({linkText(member.emailText)})</>
              )}
            </ToolbarRow>
          );
        })}
        {/* The links as rows of this list, under a Links row that adds them. */}
        <ToolbarRow
          pill={addPill(links.length, MAX_LINKS, "link")}
          menuLabel="Actions for links"
          items={
            links.length < MAX_LINKS
              ? [{ label: "Add", onClick: onAddLink }]
              : undefined
          }
          error={fieldErrors.links}
        >
          <b>Links</b>
        </ToolbarRow>
        {links.map((link, index) => (
          <ToolbarRow
            key={link.key}
            menuLabel={`Actions for link ${index + 1}`}
            items={linkItems(link, index)}
            error={Object.values(
              serverErrorsFor(fieldErrors, `links.${index}.`),
            ).join(" ")}
          >
            {link.text.trim()}
          </ToolbarRow>
        ))}
      </ul>

      <ImageListRows
        heading="Portfolio"
        field="portfolio"
        images={member.portfolio}
        fieldErrors={fieldErrors}
        cropIssues={cropIssues}
        mobileShape={mobileShape}
        keepOne={false}
        onAddImage={onAddImage}
        maxImages={MAX_PORTFOLIO_IMAGES}
        onEditImage={onEditImage}
        onMoveImage={onMoveImage}
        onDeleteImage={onDeleteImage}
        onEditMobileShape={onEditMobileShape}
      />

      {/* What the form adds: Insert (Create Staff Profiles), or Status and Submit. */}
      <div className={styles.footer}>{children}</div>
    </section>
  );
}
