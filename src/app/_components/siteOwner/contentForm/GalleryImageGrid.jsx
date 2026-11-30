// GalleryImageGrid (site owner): a page's list of gallery-shaped images (a gallery's images, a staff
// profile's portfolio), each with its two crops, caption and alt text.

import Image from "next/image";
import CropPreview from "./CropPreview";

import styles from "../../../_styling/postPage.module.css";

// One of an image's crops, as a column beside the main image: its label, then its picture or
// "None".
function Crop({ label, image, crop }) {
  return (
    <div className={styles.imageColumn}>
      <p className={styles.key}>{label}</p>
      {crop ? (
        <CropPreview
          src={image.src}
          width={image.width}
          height={image.height}
          crop={crop}
          alt={`${label} crop of ${image.altText}`}
        />
      ) : (
        <p>None</p>
      )}
    </div>
  );
}

export default function GalleryImageGrid({ heading, images }) {
  return (
    <div className={styles.imagesSection}>
      <h2 className={`${styles.key} ${styles.imagesHeader}`}>{heading}</h2>
      {/* Two images per row on desktop, so a long gallery doesn't need much scrolling. */}
      <div className={styles.imageGrid}>
        {images.map((image) => (
          // The main image and its two crops side by side, then its caption and alt text, so
          // an image doesn't take three pictures' height.
          <figure key={image.id} className={styles.galleryImage}>
            <div className={styles.imageRow}>
              <div className={styles.imageColumn}>
                <p className={styles.key}>Main</p>
                {/* Unoptimized, at its stored size, as on the post page. */}
                <Image
                  src={image.src}
                  width={image.width}
                  height={image.height}
                  alt={image.altText}
                  unoptimized
                  className={styles.mainImage}
                />
              </div>
              <Crop
                label="Thumbnail"
                image={image}
                crop={image.thumbnailCrop}
              />
              <Crop label="Mobile" image={image} crop={image.mobileCrop} />
            </div>
            <dl>
              <dt className={styles.key}>Caption:</dt>
              <dd>{image.caption ?? "None"}</dd>
              {/* The image's alt already gives screen readers this text. */}
              <dt className={styles.key} aria-hidden="true">
                Alt Text:
              </dt>
              <dd aria-hidden="true">{image.altText}</dd>
            </dl>
          </figure>
        ))}
      </div>
    </div>
  );
}
