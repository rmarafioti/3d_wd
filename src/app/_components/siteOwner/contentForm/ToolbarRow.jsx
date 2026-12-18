// ToolbarRow: one row of a review view's toolbar (Post-, Gallery-, StaffProfileToolbar): what the
// row is, its ⋮ menu (none for a read-only row) and, under it, the backend's message for it, if any.

"use client";

import ActionsMenu from "../../controls/ActionsMenu";
import Pill from "../../controls/Pill";

import styles from "../../../_styling/postToolbar.module.css";

// label, for one of the post's, gallery's or staff member's own fields, names the field before its
// value ("Header: A walk"). pill: words for a plain pill saying what can be added ("add ?"), at the
// right against its ⋮, wrapping under the row's words only when both don't fit on one line.
export default function ToolbarRow({
  label,
  pill,
  menuLabel,
  items,
  error,
  children,
}) {
  const words = (
    <span className={styles.rowLabel}>
      {label && <b>{label}: </b>}
      {children}
    </span>
  );

  return (
    <li className={styles.row}>
      <div className={styles.rowMain}>
        {pill ? (
          <span className={styles.rowStack}>
            {words}
            <Pill label={pill} tone="plain" className={styles.rowPill} />
          </span>
        ) : (
          words
        )}
        {items && (
          <ActionsMenu
            label={menuLabel}
            items={items}
            className={styles.menuCell}
            listClassName={styles.menuList}
          />
        )}
      </div>
      {error && <p className="fieldError">{error}</p>}
    </li>
  );
}
