// GalleryToolbar (site owner): the review view's list of the gallery's fields, images and mobile
// shape, each row with a ⋮ menu; it holds no gallery state, calling back to GalleryForm.

"use client";

import ToolbarRow from "../contentForm/ToolbarRow";
import ImageListRows from "../contentForm/ImageListRows";
import { isBlank } from "../../../_lib/validation";
import {
  GALLERY_FIELDS,
  OPTIONAL_GALLERY_FIELDS,
} from "../../../_lib/galleryFields";

import styles from "../../../_styling/postToolbar.module.css";

export default function GalleryToolbar({
  values,
  fieldErrors,
  cropIssues,
  mobileShape,
  onEditField,
  onDeleteField,
  onEditImage,
  onMoveImage,
  onDeleteImage,
  onEditMobileShape,
  children,
}) {
  return (
    <section aria-label="Gallery contents" className={styles.toolbar}>
      <ul className={styles.rows}>
        <ToolbarRow
          label={GALLERY_FIELDS.galleryName.label}
          menuLabel={`Actions for ${GALLERY_FIELDS.galleryName.name}`}
          items={[{ label: "Edit", onClick: () => onEditField("galleryName") }]}
          error={fieldErrors.galleryName}
        >
          {values.galleryName.trim()}
        </ToolbarRow>
        {OPTIONAL_GALLERY_FIELDS.map((field) => {
          const { label, name, empty } = GALLERY_FIELDS[field];
          const isEmpty = isBlank(values[field]);
          const items = isEmpty
            ? [{ label: "Add", onClick: () => onEditField(field) }]
            : [
                { label: "Edit", onClick: () => onEditField(field) },
                { label: "Delete", onClick: () => onDeleteField(field) },
              ];
          return (
            <ToolbarRow
              key={field}
              // While empty, the row's own words ("No title") already name the field.
              label={isEmpty ? undefined : label}
              menuLabel={`Actions for ${name}`}
              items={items}
              error={fieldErrors[field]}
            >
              {isEmpty ? empty : values[field].trim()}
            </ToolbarRow>
          );
        })}
      </ul>

      <ImageListRows
        heading="Images"
        field="images"
        images={values.images}
        fieldErrors={fieldErrors}
        cropIssues={cropIssues}
        mobileShape={mobileShape}
        keepOne
        onEditImage={onEditImage}
        onMoveImage={onMoveImage}
        onDeleteImage={onDeleteImage}
        onEditMobileShape={onEditMobileShape}
      />

      {/* The Published switch (Create) and Submit, owned by GalleryForm. */}
      <div className={styles.footer}>{children}</div>
    </section>
  );
}
