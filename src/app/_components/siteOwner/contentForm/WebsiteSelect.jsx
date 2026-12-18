// WebsiteSelect (site owner): a create form's "Choose a website" select, with its field message,
// for a site owner with more than one website.

"use client";

import styles from "../../../_styling/postForm.module.css";

// id: the select's id, for its label; onBlur and message: a form that checks the choice on leaving
// the field passes both.
export default function WebsiteSelect({
  id,
  websites,
  value,
  onChange,
  onBlur,
  message,
}) {
  return (
    <section className={styles.websiteSection}>
      <label htmlFor={id}>Website</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className={styles.websiteDropdown}
      >
        <option value="">Choose a website</option>
        {websites.map((website) => (
          <option key={website.id} value={website.id}>
            {website.websiteName}
          </option>
        ))}
      </select>
      {message && <p className="fieldError">{message}</p>}
    </section>
  );
}
