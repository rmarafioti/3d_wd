// StaffBuilder (site owner): Create Staff Profiles, a website's staff built in one form, its first
// members (at least one) saved together with one Submit, all or none. Each member is filled in
// StaffMemberEditor and joins the read-only list on "Add staff member".

"use client";

import { useState } from "react";
import {
  FORM_TIMED_OUT_MESSAGE,
  useFormTimeout,
} from "../../../_hooks/useFormTimeout";
import { useObjectUrlCleanup } from "../../../_hooks/useObjectUrlCleanup";
import StaffMemberEditor from "./StaffMemberEditor";
import PostStepDialog from "../contentForm/PostStepDialog";
import ToolbarRow from "../contentForm/ToolbarRow";
import StatusSection from "../contentForm/StatusSection";
import PublishDateField from "../contentForm/PublishDateField";
import SubmitProgressDialog from "../contentForm/SubmitProgressDialog";
import { serverErrorsFor } from "../contentForm/ImageField";
import { releaseObjectUrl } from "../../../_lib/objectUrls";
import ConfirmDialog from "../../dialogs/ConfirmDialog";
import MessageDialog from "../../dialogs/MessageDialog";
import { isBlank, validatePublishAt } from "../../../_lib/validation";
import { uploadPicked } from "../../../_lib/uploadImages";
import { withoutFieldErrors } from "../../../_lib/serverErrors";
import { publishAtPayload } from "../../../_lib/publishAt";
import { findAbility } from "../../../_lib/abilities";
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

import styles from "../../../_styling/postForm.module.css";
import toolbarStyles from "../../../_styling/postToolbar.module.css";
import profileStyles from "../../../_styling/staffProfile.module.css";

const STATUS_HELP =
  "Set your staff to published for them to be live on your website, or draft to save them and publish them at a later date.";
const BATCH_FULL_NOTE =
  "Add up to 5 staff members here. You can add more once the staff is saved.";

// websites: those that have Staff Profiles and no staff yet; onSubmit: useStaffProfiles().createStaff.
export default function StaffBuilder({
  websites,
  onSubmit,
  onSuccess,
  onClose,
}) {
  const [websiteId, setWebsiteId] = useState(
    websites.length === 1 ? websites[0].id : "",
  );
  // With more than one website, the first step picks it; then the first member's editor opens.
  const [choosingWebsite, setChoosingWebsite] = useState(websites.length > 1);
  const [members, setMembers] = useState([]);
  // The new member open in StaffMemberEditor until it is added, or null on the staff's review
  // view.
  const [editing, setEditing] = useState(() =>
    websites.length > 1 ? null : emptyMember(),
  );
  const [status, setStatus] = useState("published");
  const [publishDate, setPublishDate] = useState("");
  const [publishDateTouched, setPublishDateTouched] = useState(false);
  // Whether the new member has anything entered, so leaving it asks first.
  const [memberChanged, setMemberChanged] = useState(false);
  // The open "Are you sure…?": "staff" (cancel the whole staff), "member" (leave the new member),
  // or null.
  const [confirmingCancel, setConfirmingCancel] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [timedOut, setTimedOut] = useState(false);

  const shown = editing ? [...members, editing] : members;
  const releaseAll = useObjectUrlCleanup(shown.flatMap(memberObjectUrls));
  useFormTimeout(() => {
    releaseAll();
    setMembers([]);
    setEditing(null);
    setTimedOut(true);
  });

  const website = websites.find((item) => item.id === websiteId);
  const frame = website && findAbility(website, "staffProfiles").frame;
  const publishAtError = status === "draft" && validatePublishAt(publishDate);
  const isValid = members.length > 0 && !publishAtError;
  const fieldErrors = serverError?.fields ?? {};
  const batchFull = members.length >= MAX_STAFF_BATCH;

  function dropServerErrors(matches) {
    setServerError((current) => withoutFieldErrors(current, matches));
  }

  // Cancelling before anything is entered closes at once; after, it asks first.
  function requestCancel() {
    if (members.length === 0 && (!editing || isBlank(editing.name))) {
      onClose();
      return;
    }
    setConfirmingCancel("staff");
  }

  // Opens a new member's editor, with nothing entered yet.
  function openMember(member) {
    setEditing(member);
    setMemberChanged(false);
  }

  // The X, Esc or the Name step's Cancel on a member's editor: the first member cancels the staff;
  // a later one leaves the staff as it was, asking first once anything is entered.
  function cancelMember() {
    if (members.length === 0) requestCancel();
    else if (memberChanged) setConfirmingCancel("member");
    else setEditing(null);
  }

  // Confirming a cancel: the whole form closes, or only the member's editor.
  function confirmCancel() {
    if (confirmingCancel === "staff") {
      onClose();
      return;
    }
    setConfirmingCancel(null);
    setEditing(null);
  }

  // "Add staff member" puts the new member in the staff's list, though nothing is saved until the
  // staff's own Submit; "+ Add member" there adds another.
  function addMember() {
    setMembers((current) => [...current, editing]);
    dropServerErrors((path) => path === "profiles");
    setEditing(null);
  }

  function changePublishDate(date) {
    setPublishDate(date);
    dropServerErrors((path) => path === "publishAt");
  }

  // Uploads every member's picked files in one run, then swaps their stored src and size in, the
  // crops scaled, into the form too, before any upload error is thrown, so a retry uploads only
  // the rest.
  async function uploadNewFiles() {
    const picked = members.flatMap((member) =>
      memberUploads(member, member.name.trim()),
    );
    if (picked.length === 0) return members;
    const { storedBySrc, error } = await uploadPicked(
      { websiteId, kind: "staffProfile" },
      picked,
      setProgress,
    );
    picked
      .filter((image) => storedBySrc.has(image.src))
      .forEach((image) => releaseObjectUrl(image.src));
    const swap = (member) => withStoredMember(member, storedBySrc, frame);
    setMembers((current) => current.map(swap));
    if (error) throw error;
    return members.map(swap);
  }

  async function handleSubmit() {
    if (!isValid || submitting) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const uploaded = await uploadNewFiles();
      setProgress("Saving your staff…");
      const profiles = await onSubmit({
        websiteId,
        status,
        ...publishAtPayload(status, publishDate),
        profiles: uploaded.map(toProfilePayload),
      });
      onSuccess(profiles);
    } catch (err) {
      // Nothing was saved, and everything entered stays.
      setServerError({ message: err.message, fields: err.fields });
      setProgress(null);
      setSubmitting(false);
    }
  }

  function renderWebsiteStep() {
    return (
      <PostStepDialog
        title="Choose the website"
        primaryLabel="Next"
        primaryDisabled={isBlank(websiteId)}
        onPrimary={() => {
          setChoosingWebsite(false);
          openMember(emptyMember());
        }}
        onCancel={onClose}
      >
        <section className={styles.websiteSection}>
          <label htmlFor="staff-website">Website</label>
          <select
            id="staff-website"
            value={websiteId}
            onChange={(e) => setWebsiteId(e.target.value)}
            className={styles.websiteDropdown}
          >
            <option value="">Choose a website</option>
            {websites.map((item) => (
              <option key={item.id} value={item.id}>
                {item.websiteName}
              </option>
            ))}
          </select>
        </section>
      </PostStepDialog>
    );
  }

  function renderReview() {
    return (
      <PostStepDialog
        title="Create Staff Profiles"
        onCancel={requestCancel}
        withCloseButton
      >
        <section aria-label="Staff" className={profileStyles.staffList}>
          <h3 className={toolbarStyles.separator}>Staff members</h3>
          {fieldErrors.profiles && (
            <p className="fieldError">{fieldErrors.profiles}</p>
          )}
          <ul className={toolbarStyles.rows}>
            {/* Read only: each member was finished in its own form. */}
            {members.map((member, index) => (
              <ToolbarRow
                key={member.key}
                error={Object.values(
                  serverErrorsFor(fieldErrors, `profiles.${index}.`),
                ).join(" ")}
              >
                {member.name.trim()}
              </ToolbarRow>
            ))}
          </ul>
          <div className={toolbarStyles.footer}>
            <button
              type="button"
              disabled={batchFull}
              onClick={() => openMember(emptyMember())}
            >
              + Add member
            </button>
            {batchFull && (
              <p className={styles.message}>
                <i>*{BATCH_FULL_NOTE}</i>
              </p>
            )}
            <StatusSection
              help={STATUS_HELP}
              status={status}
              onChange={setStatus}
            >
              <PublishDateField
                publishDate={publishDate}
                onChange={changePublishDate}
                onBlur={() => setPublishDateTouched(true)}
                message={
                  (publishDateTouched && publishAtError) ||
                  fieldErrors.publishAt
                }
                note={STAFF_PROFILE_PUBLISH_DATE_NOTE}
              />
            </StatusSection>
            <button
              type="button"
              disabled={!isValid || submitting}
              onClick={handleSubmit}
            >
              Submit
            </button>
            {serverError?.message && <p>{serverError.message}</p>}
          </div>
        </section>
      </PostStepDialog>
    );
  }

  if (timedOut) {
    return <MessageDialog message={FORM_TIMED_OUT_MESSAGE} onClose={onClose} />;
  }

  return (
    <>
      {choosingWebsite && renderWebsiteStep()}
      {!choosingWebsite && !editing && renderReview()}
      {editing && (
        <StaffMemberEditor
          // A fresh editor for each member, so each starts on its own step.
          key={editing.key}
          title="Add a staff member"
          frame={frame}
          member={editing}
          onChange={(update) => {
            setEditing(update);
            setMemberChanged(true);
          }}
          startAtName
          // A new member has no backend messages of its own yet.
          fieldErrors={{}}
          onServerFieldsChanged={() => {}}
          onCancel={cancelMember}
        >
          <button
            type="button"
            disabled={!memberIsValid(editing)}
            onClick={addMember}
          >
            Add staff member
          </button>
        </StaffMemberEditor>
      )}
      {confirmingCancel === "staff" && (
        <ConfirmDialog
          message="Are you sure you want to cancel creating your staff?"
          confirmLabel="Yes, cancel"
          cancelLabel="Keep editing"
          onConfirm={confirmCancel}
          onClose={() => setConfirmingCancel(null)}
        />
      )}
      {confirmingCancel === "member" && (
        <ConfirmDialog
          message="Are you sure you want to cancel adding this staff member?"
          confirmLabel="Yes, cancel"
          cancelLabel="Keep editing"
          onConfirm={confirmCancel}
          onClose={() => setConfirmingCancel(null)}
        />
      )}
      {progress && <SubmitProgressDialog message={progress} />}
    </>
  );
}
