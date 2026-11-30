// MobileShapeDialog: "Edit mobile shape" for a list of gallery-shaped images, from its toolbar's
// Mobile Shape row; Save reshapes every mobile crop in the list.

"use client";

import PostStepDialog from "./PostStepDialog";
import MobileShapePicker from "./MobileShapePicker";

// value: the shape picked in the dialog; current: the list's shape now, which Save waits to differ
// from.
export default function MobileShapeDialog({
  value,
  current,
  onChange,
  onSave,
  onCancel,
}) {
  return (
    <PostStepDialog
      title="Edit mobile shape"
      note="Changing the shape reshapes every image's mobile crop around its centre. You can adjust each one afterwards."
      primaryLabel="Save"
      primaryDisabled={value === current}
      onPrimary={onSave}
      onCancel={onCancel}
    >
      <MobileShapePicker value={value} onChange={onChange} />
    </PostStepDialog>
  );
}
