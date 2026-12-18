// StatusSection (site owner): a create form's Status, the Published switch with its help text and,
// on draft, the publish date field; PublishDateSection, that field alone in Edit of a draft.

"use client";

import Toggle from "../../controls/Toggle";

import styles from "../../../_styling/postForm.module.css";

// Edit of a draft: the publish date field the form passes in, under its own heading in the place
// of Status.
export function PublishDateSection({ children }) {
  return (
    <div className={styles.statusSection}>
      <p className={styles.statusHeader}>Publish date</p>
      {children}
    </div>
  );
}

// help: what published and draft mean for this kind of content; children: the publish date field,
// shown only on draft.
export default function StatusSection({ help, status, onChange, children }) {
  return (
    <div className={styles.statusSection}>
      {/* A heading for the section, not the switch's label: the switch is named "Published" so
          screen readers announce what "on" means. */}
      <p className={styles.statusHeader}>Status</p>
      <p className={styles.message}>
        <i>*{help}</i>
      </p>
      <Toggle
        label="Published"
        statusColors
        offLabel="draft"
        onLabel="published"
        checked={status === "published"}
        onChange={(published) => onChange(published ? "published" : "draft")}
      />
      {status === "draft" && children}
    </div>
  );
}
