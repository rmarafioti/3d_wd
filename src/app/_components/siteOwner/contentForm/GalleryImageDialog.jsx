// GalleryImageDialog: Add or Edit one gallery-shaped image (a gallery's, or a staff profile's
// portfolio image): its file and alt text, caption and crops, on the form's working copy.

"use client";

import { useId } from "react";
import PostStepDialog from "./PostStepDialog";
import ImageField from "./ImageField";
import GalleryCropField from "./GalleryCropField";
import CharacterCount from "../../fields/CharacterCount";
import FieldLabel from "../../fields/FieldLabel";
import { validateGalleryImage } from "../../../_lib/validation";
import { cropRules, imageCropIssues } from "../../../_lib/crops";
import { MAX_CAPTION } from "../../../_lib/galleryFields";

import styles from "../../../_styling/postForm.module.css";

// image: the working copy; images: the list it joins, whose other images' crops it must match;
// serverErrors: its backend messages by path within the image.
export default function GalleryImageDialog({
  title,
  note,
  image,
  images,
  serverErrors,
  onPatch,
  onInsert,
  onCancel,
}) {
  const captionId = useId();
  const ownErrors = validateGalleryImage(image);
  // What the list's other images ask of this one's crops: Insert waits for them too.
  const rules = cropRules(images, image.key);
  const cropProblems = imageCropIssues(image, rules);

  return (
    <PostStepDialog
      title={title}
      note={note}
      primaryLabel="Insert"
      primaryDisabled={
        Object.keys(ownErrors).length > 0 || cropProblems.length > 0
      }
      onPrimary={onInsert}
      onCancel={onCancel}
    >
      <ImageField value={image} onPatch={onPatch} serverErrors={serverErrors} />
      <FieldLabel
        htmlFor={captionId}
        label="Caption"
        note="Optional. Shown with the image on your website."
        count={
          <CharacterCount
            id={`${captionId}-count`}
            value={image.caption}
            max={MAX_CAPTION}
          />
        }
      />
      <input
        id={captionId}
        type="text"
        maxLength={MAX_CAPTION}
        aria-describedby={`${captionId}-count`}
        value={image.caption}
        onChange={(e) => onPatch({ caption: e.target.value })}
        className={styles.input}
      />
      {(ownErrors.caption || serverErrors.caption) && (
        <p className="fieldError">
          {ownErrors.caption ?? serverErrors.caption}
        </p>
      )}
      <GalleryCropField
        image={image}
        rules={rules}
        onPatch={onPatch}
        serverErrors={serverErrors}
      />
    </PostStepDialog>
  );
}
