// StaffProfilePreview (site owner): one staff member's profile as it may read on the client
// website, drawn from the profile form's unsaved values.

import Image from "next/image";
import CropPreview from "../contentForm/CropPreview";
import { isBlank } from "../../../_lib/validation";
import { EMAIL_TEXT_DEFAULT } from "../../../_lib/staffProfileFields";

import styles from "../../../_styling/postPreview.module.css";
import galleryStyles from "../../../_styling/galleryForm.module.css";
import profileStyles from "../../../_styling/staffProfile.module.css";

export default function StaffProfilePreview({ member }) {
  const { name, bio, email, emailText, photo, links, portfolio } = member;
  return (
    <section aria-label="Staff profile preview" className={styles.preview}>
      {/* In the toolbar's order: the name, then the main photo. */}
      {!isBlank(name) && <h3>{name.trim()}</h3>}
      {/* The photo as its frame crops it, the shape the website shows. */}
      {photo && (
        <div className={profileStyles.previewPhoto}>
          <CropPreview
            src={photo.src}
            width={photo.width}
            height={photo.height}
            crop={photo.crop}
            alt={photo.altText.trim()}
          />
        </div>
      )}
      {/* pre-line keeps the line breaks the site owner typed (docs/api.md → Validation rules). */}
      {!isBlank(bio) && <p style={{ whiteSpace: "pre-line" }}>{bio.trim()}</p>}
      {!isBlank(email) && (
        <p>
          <a href={`mailto:${email.trim()}`}>
            {isBlank(emailText) ? EMAIL_TEXT_DEFAULT : emailText.trim()}
          </a>
        </p>
      )}
      {links.length > 0 && (
        <ul className={profileStyles.links}>
          {links.map((link) => (
            <li key={link.key}>
              <a href={link.url.trim()} target="_blank" rel="noreferrer">
                {link.text.trim()}
              </a>
            </li>
          ))}
        </ul>
      )}
      <div className={galleryStyles.previewImages}>
        {portfolio.map((image) => (
          <figure key={image.key} className={galleryStyles.previewFigure}>
            {/* Unoptimized, so an object URL needs no host list, as in PostPreview. */}
            <Image
              src={image.src}
              width={image.width}
              height={image.height}
              alt={image.altText.trim()}
              unoptimized
            />
            {!isBlank(image.caption) && (
              <figcaption>{image.caption.trim()}</figcaption>
            )}
          </figure>
        ))}
      </div>
    </section>
  );
}
