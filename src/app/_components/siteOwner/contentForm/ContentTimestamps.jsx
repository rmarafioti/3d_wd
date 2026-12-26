// ContentTimestamps (site owner): a post, gallery, staff profile or FAQ page's created and
// last-updated dates, in the browser's locale.

"use client";

import styles from "../../../_styling/postPage.module.css";

export default function ContentTimestamps({ createdAt, updatedAt }) {
  return (
    <div className={styles.timeStampSection}>
      <p>
        <span className={styles.key}>Created:</span>{" "}
        {new Date(createdAt).toLocaleString()}
      </p>
      <p>
        <span className={styles.key}>Last updated:</span>{" "}
        {new Date(updatedAt).toLocaleString()}
      </p>
    </div>
  );
}
