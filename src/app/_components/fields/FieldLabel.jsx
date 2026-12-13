// FieldLabel: a field's label with its character count at the far end of the same line, and an
// optional help note under them, so the label, note and field read as one group.

import styles from "../../_styling/postForm.module.css";

export default function FieldLabel({ htmlFor, label, note, count }) {
  return (
    <>
      <div className={styles.labelRow}>
        <label htmlFor={htmlFor}>{label}</label>
        {count}
      </div>
      {note && (
        <p className={styles.message}>
          <i>*{note}</i>
        </p>
      )}
    </>
  );
}
