// ContentStatus (site owner): a post, gallery, staff profile or FAQ page's status pill and
// Published switch, with a draft's publish date under them where the content has one.

"use client";

import Toggle from "../../controls/Toggle";
import Pill from "../../controls/Pill";
import PublishDateEditor from "./PublishDateEditor";
import { statusTone } from "../../../_lib/pillTones";

import styles from "../../../_styling/postPage.module.css";

// status and publishAt are the saved values; onChange(published) and onPublishAtSave(publishAt)
// send the requests; content with no publish date (an FAQ) leaves onPublishAtSave out.
// The switch is disabled while pending.
export default function ContentStatus({
  status,
  publishAt,
  pending,
  onChange,
  onPublishAtSave,
  publishDateNote,
}) {
  return (
    <>
      <div className={styles.statusRow}>
        <Pill
          label={status}
          tone={statusTone(status)}
          className={styles.statusPill}
        />
        <Toggle
          label="Published"
          statusColors
          offLabel="draft"
          onLabel="published"
          checked={status === "published"}
          disabled={pending}
          onChange={onChange}
        />
      </div>
      {/* Keyed on the saved date, so a save (or the switch clearing it) starts the field afresh. */}
      {status === "draft" && onPublishAtSave && (
        <PublishDateEditor
          key={publishAt ?? "none"}
          publishAt={publishAt}
          onSave={onPublishAtSave}
          note={publishDateNote}
        />
      )}
    </>
  );
}
