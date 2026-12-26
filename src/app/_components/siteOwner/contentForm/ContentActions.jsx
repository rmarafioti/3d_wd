// ContentActions (site owner): the Edit and Delete buttons at the end of a post, gallery, staff
// profile or FAQ page, the dialog that confirms the delete and the page's error dialog.

"use client";

import ConfirmDialog from "../../dialogs/ConfirmDialog";
import MessageDialog from "../../dialogs/MessageDialog";

import styles from "../../../_styling/postPage.module.css";

// noun names the item in the buttons ("Post" reads "Edit Post", "Delete Post"). Both buttons are
// disabled while the delete is in flight; editDisabled also holds Edit back (a staff profile waits
// for its frame). message: a failed status change or delete, shown until onMessageClose; closing it
// leaves the item on screen as it was.
export default function ContentActions({
  noun,
  editDisabled = false,
  deletePending,
  onEdit,
  onDelete,
  confirmingDelete,
  deleteMessage,
  onConfirmDelete,
  onCancelDelete,
  message,
  onMessageClose,
}) {
  return (
    <>
      <div className={styles.actionRow}>
        <button
          type="button"
          disabled={deletePending || editDisabled}
          onClick={onEdit}
        >
          Edit {noun}
        </button>
        <button type="button" disabled={deletePending} onClick={onDelete}>
          {deletePending ? "Deleting…" : `Delete ${noun}`}
        </button>
      </div>
      {confirmingDelete && (
        <ConfirmDialog
          message={deleteMessage}
          confirmLabel={`Delete ${noun}`}
          onConfirm={onConfirmDelete}
          onClose={onCancelDelete}
        />
      )}
      {message && <MessageDialog message={message} onClose={onMessageClose} />}
    </>
  );
}
