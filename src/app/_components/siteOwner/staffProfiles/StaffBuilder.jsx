// StaffBuilder (site owner): Create Staff Profiles, a website's first staff members in one
// SectionBuilder, each filled in StaffMemberEditor, their files uploaded on Submit.

"use client";

import SectionBuilder from "../contentForm/SectionBuilder";
import StaffMemberEditor from "./StaffMemberEditor";
import { uploadPicked } from "../../../_lib/uploadImages";
import {
  emptyMember,
  memberIsValid,
  memberObjectUrls,
  memberUploads,
  toProfilePayload,
  withStoredMember,
} from "../../../_lib/staffProfiles";
import {
  MAX_STAFF_BATCH,
  STAFF_PROFILE_PUBLISH_DATE_NOTE,
} from "../../../_lib/staffProfileFields";

const COPY = {
  title: "Create Staff Profiles",
  sectionName: "Staff",
  listHeading: "Staff members",
  addItem: "+ Add member",
  full: "Add up to 5 staff members here. You can add more once the staff is saved.",
  statusHelp:
    "Set your staff to published for them to be live on your website, or draft to save them and publish them at a later date.",
  saving: "Saving your staff…",
  cancelSection: "Are you sure you want to cancel creating your staff?",
  cancelItem: "Are you sure you want to cancel adding this staff member?",
  deleteItem: (name) => `Are you sure you want to delete ${name}?`,
};

function memberName(member) {
  return member.name.trim();
}

// Uploads every member's picked files in one run, then swaps in their stored src and size, the crops
// scaled.
async function uploadMembers({ websiteId, ability, items, onProgress }) {
  const picked = items.flatMap((member) =>
    memberUploads(member, memberName(member)),
  );
  if (picked.length === 0) return { items };
  const { storedBySrc, error } = await uploadPicked(
    { websiteId, kind: "staffProfile" },
    picked,
    onProgress,
  );
  return {
    items: items.map((member) =>
      withStoredMember(member, storedBySrc, ability.frame),
    ),
    error,
  };
}

function renderMemberEditor({
  item,
  isNew,
  canInsert,
  ability,
  fieldErrors,
  onChange,
  onServerFieldsChanged,
  onInsert,
  onCancel,
}) {
  return (
    <StaffMemberEditor
      // A fresh editor for each member, so each starts on its own step.
      key={item.key}
      title={isNew ? "Add a staff member" : "Edit staff member"}
      frame={ability.frame}
      member={item}
      onChange={onChange}
      startAtName={isNew}
      fieldErrors={fieldErrors}
      onServerFieldsChanged={onServerFieldsChanged}
      onCancel={onCancel}
    >
      <button type="button" disabled={!canInsert} onClick={onInsert}>
        {isNew ? "Insert" : "Save"}
      </button>
    </StaffMemberEditor>
  );
}

// websites: those that have Staff Profiles and no staff yet. onSubmit: useStaffProfiles().createMany;
// onRequest: useAbilities().request; onSuccess: SectionBuilder's.
export default function StaffBuilder(props) {
  return (
    <SectionBuilder
      {...props}
      kind="staffProfiles"
      copy={COPY}
      field="profiles"
      maxItems={MAX_STAFF_BATCH}
      emptyItem={emptyMember}
      itemIsValid={memberIsValid}
      itemName={memberName}
      itemObjectUrls={memberObjectUrls}
      toItemPayload={toProfilePayload}
      renderEditor={renderMemberEditor}
      publishDateNote={STAFF_PROFILE_PUBLISH_DATE_NOTE}
      uploadItems={uploadMembers}
    />
  );
}
