// FrameDialog (site owner): adding Staff Profiles to a website, which first asks the shape every
// staff photo is cropped to, square or portrait (Ability.frame), then adds it.

"use client";

import { useState } from "react";
import PostStepDialog from "../contentForm/PostStepDialog";
import { FRAMES } from "../../../_lib/abilities";

import styles from "../../../_styling/staffProfile.module.css";
import formStyles from "../../../_styling/postForm.module.css";

// The question, word for word from docs/api.md → Notes, Abilities.
const QUESTION =
  "If you use a main photo for each staff member (a profile photo), which shape: square or portrait?";

// onAdd(frame): sends the add, resolving once it is saved or throwing its ApiError, which shows
// under the buttons with the dialog kept open.
export default function FrameDialog({ websiteName, onAdd, onCancel }) {
  const [frame, setFrame] = useState(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(null);

  async function handleAdd() {
    setAdding(true);
    setError(null);
    try {
      await onAdd(frame);
    } catch (err) {
      setError(err.message);
      setAdding(false);
    }
  }

  return (
    <PostStepDialog
      title={`Add Staff Profiles to ${websiteName}`}
      primaryLabel={adding ? "Adding…" : "Add"}
      primaryDisabled={!frame || adding}
      onPrimary={handleAdd}
      onCancel={onCancel}
    >
      <fieldset className={styles.frames}>
        <legend>{QUESTION}</legend>
        {Object.entries(FRAMES).map(([value, { label }]) => (
          <label key={value} className={styles.frameOption}>
            <input
              type="radio"
              name="frame"
              value={value}
              checked={frame === value}
              onChange={() => setFrame(value)}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <p className={formStyles.message}>
        <i>
          *Chosen once: if Staff Profiles was added before, its first shape is
          kept.
        </i>
      </p>
      {error && <p className="fieldError">{error}</p>}
    </PostStepDialog>
  );
}
