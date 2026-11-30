// ImageListRows: a review view's toolbar list of gallery-shaped images (a gallery's images, a staff
// profile's portfolio): its heading (or a first row that adds) and messages, a row per image, and
// the Mobile Shape row.

"use client";

import { useId } from "react";
import Image from "next/image";
import { GoChevronDown, GoChevronUp } from "react-icons/go";
import ToolbarRow from "./ToolbarRow";
import { serverErrorsFor } from "./ImageField";
import { imageNames } from "../../../_lib/galleryFields";

import styles from "../../../_styling/postToolbar.module.css";

// field: the list's name in the backend's messages ("images", "portfolio"); cropIssues: the list's
// crop issues (cropIssues in _lib/crops.js); keepOne: whether the only image can't be deleted (a
// gallery needs one). onAddImage, when given (a staff profile's portfolio), makes the heading the
// list's first row, like the toolbar's other rows: its pill and ⋮ offer Add until the list holds
// maxImages, and the list's messages show under it.
// The pill on a list's adding row: "add ?" while empty, then "add another {item}" (image, link),
// and none at the limit.
export function addPill(count, max, item) {
  if (count >= max) return undefined;
  return count === 0 ? "add ?" : `add another ${item}`;
}

export default function ImageListRows({
  heading,
  field,
  images,
  fieldErrors,
  cropIssues,
  mobileShape,
  keepOne,
  onAddImage,
  maxImages,
  onEditImage,
  onMoveImage,
  onDeleteImage,
  onEditMobileShape,
}) {
  const names = imageNames(images);
  // The backend's message on the whole list, then what its crops still lack, which holds Submit
  // back.
  const listMessages = [fieldErrors[field], ...cropIssues.messages].filter(
    Boolean,
  );
  const headingId = useId();

  function imageItems(image, index) {
    const name = names[index];
    const items = [{ label: "Edit", onClick: () => onEditImage(image) }];
    if (index > 0) {
      items.push({
        label: `Move ${name} up`,
        title: "Move up",
        Icon: GoChevronUp,
        keepOpen: true,
        onClick: () => onMoveImage(index, -1),
      });
    }
    if (index < images.length - 1) {
      items.push({
        label: `Move ${name} down`,
        title: "Move down",
        Icon: GoChevronDown,
        keepOpen: true,
        onClick: () => onMoveImage(index, 1),
      });
    }
    if (!keepOne || images.length > 1) {
      items.push({ label: "Delete", onClick: () => onDeleteImage(image) });
    }
    return items;
  }

  return (
    <>
      {/* Separates the images from the fields above them. */}
      {!onAddImage && (
        <>
          <h3 id={headingId} className={styles.separator}>
            {heading}
          </h3>
          {listMessages.map((message) => (
            <p key={message} className="fieldError">
              {message}
            </p>
          ))}
        </>
      )}
      {/* With the Mobile Shape row under it, no gap: that row reads as the list's last. */}
      <ul
        aria-labelledby={headingId}
        className={`${styles.rows} ${mobileShape ? styles.joinedRows : ""}`}
      >
        {onAddImage && (
          <ToolbarRow
            pill={addPill(images.length, maxImages, "image")}
            menuLabel={`Actions for ${heading.toLowerCase()}`}
            items={
              images.length < maxImages
                ? [{ label: "Add", onClick: onAddImage }]
                : undefined
            }
            error={listMessages.join(" ")}
          >
            <b id={headingId}>{heading}</b>
          </ToolbarRow>
        )}
        {images.map((image, index) => (
          <ToolbarRow
            key={image.key}
            menuLabel={`Actions for ${names[index]}`}
            items={imageItems(image, index)}
            error={[
              cropIssues.rows[image.key],
              ...Object.values(
                serverErrorsFor(fieldErrors, `${field}.${index}.`),
              ),
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {/* The photo itself, so it is told apart at a glance; alt="" since its alt text follows. */}
            <Image
              src={image.src}
              width={image.width}
              height={image.height}
              alt=""
              unoptimized
              className={styles.rowThumbnail}
            />
            {image.altText.trim()}
          </ToolbarRow>
        ))}
      </ul>

      {/* The list's mobile shape, under every image, since it applies to all of them. */}
      {mobileShape && (
        <ul className={styles.rows}>
          <ToolbarRow
            label="Mobile Shape"
            menuLabel="Actions for mobile shape"
            items={[{ label: "Edit", onClick: onEditMobileShape }]}
          >
            {mobileShape.label}
          </ToolbarRow>
        </ul>
      )}
    </>
  );
}
