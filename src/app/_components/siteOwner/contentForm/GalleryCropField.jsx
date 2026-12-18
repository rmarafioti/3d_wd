// GalleryCropField: the Crops section of a gallery image's dialog, a thumbnail row and a mobile row,
// each opening CropDialog.

"use client";

import { useState } from "react";
import CropPreview from "./CropPreview";
import CropDialog from "./CropDialog";
import { isBlank } from "../../../_lib/validation";
import { DIFFERENT_SHAPE, imageCropIssues } from "../../../_lib/crops";

import styles from "../../../_styling/galleryForm.module.css";

const REQUIRED_NOTE = "Required, since your other images have one.";

const CROPS = [
  {
    kind: "thumbnail",
    field: "thumbnailCrop",
    label: "Thumbnail",
    note: "A square version for your gallery's grid. Clicking it opens the full image.",
    action: "Crop for thumbnail",
    isRequired: (rules) => rules.thumbnailRequired,
  },
  {
    kind: "mobile",
    field: "mobileCrop",
    label: "Mobile",
    note: "A taller version shown on phones, so the image fills more of the screen.",
    action: "Crop for mobile",
    isRequired: (rules) => rules.mobileRequired,
  },
];

// image: the dialog's working copy; rules: cropRules for it, what the gallery's other images ask of
// this one (a crop any of them has is required, and a mobile crop is cropped in their shape);
// serverErrors: its backend messages by path within the image ({ thumbnailCrop: "…",
// "mobileCrop.x": "…" }).
export default function GalleryCropField({
  image,
  rules,
  onPatch,
  serverErrors,
}) {
  // The CROPS entry whose dialog is open, or null. It is the only state here: each crop goes back to
  // the form's working copy (a gallery's or a portfolio's) through onPatch, so the image's Cancel
  // still drops it.
  const [cropping, setCropping] = useState(null);
  const hasImage = !isBlank(image.src);

  // A mobile crop of another shape than the other images' (possible only in a gallery saved before
  // every mobile crop had to share one shape, since a new one is cropped in theirs), then the
  // backend's message for the crop or one of its numbers (thumbnailCrop.x…).
  function errorFor(field) {
    if (
      field === "mobileCrop" &&
      imageCropIssues(image, rules).includes(DIFFERENT_SHAPE)
    )
      return DIFFERENT_SHAPE;
    const entry = Object.entries(serverErrors).find(
      ([path]) => path === field || path.startsWith(`${field}.`),
    );
    return entry?.[1];
  }

  return (
    <section className={styles.crops}>
      <p className={styles.cropsHeader}>
        Crops <i className={styles.optional}>*Optional</i>
      </p>
      {CROPS.map((option) => {
        const { kind, field, label, note, action, isRequired } = option;
        const crop = image[field];
        const error = errorFor(field);
        return (
          <div key={kind} className={styles.cropRow}>
            <p className={styles.cropLabel}>{label}</p>
            <p className={styles.cropNote}>
              <i>*{note}</i>
            </p>
            {isRequired(rules) && (
              <p className={styles.cropNote}>
                <i>*{REQUIRED_NOTE}</i>
              </p>
            )}
            <div className={styles.cropBody}>
              {crop && hasImage && (
                <CropPreview
                  src={image.src}
                  width={image.width}
                  height={image.height}
                  crop={crop}
                  alt={`${label} crop`}
                />
              )}
              <div className={styles.cropButtons}>
                <button
                  type="button"
                  disabled={!hasImage}
                  aria-label={
                    crop ? `Edit ${label.toLowerCase()} crop` : action
                  }
                  onClick={() => setCropping(option)}
                >
                  {crop ? "Edit crop" : action}
                </button>
                {crop && (
                  <button
                    type="button"
                    aria-label={`Remove ${label.toLowerCase()} crop`}
                    onClick={() => onPatch({ [field]: null })}
                  >
                    Remove crop
                  </button>
                )}
              </div>
            </div>
            {error && <p className="fieldError">{error}</p>}
          </div>
        );
      })}
      {cropping && (
        <CropDialog
          kind={cropping.kind}
          image={image}
          initialCrop={image[cropping.field]}
          galleryShape={rules.mobileShape}
          onSave={(crop) => {
            onPatch({ [cropping.field]: crop });
            setCropping(null);
          }}
          onCancel={() => setCropping(null)}
        />
      )}
    </section>
  );
}
