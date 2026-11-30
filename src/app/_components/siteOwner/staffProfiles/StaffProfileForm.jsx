// StaffProfileForm (site owner): one staff member's profile, "Add a staff member" (create) or Edit
// Staff Profile. It holds the member, its status and publish date, the uploads and the save;
// StaffMemberEditor draws the steps and dialogs.

"use client";

import { useState } from "react";
import {
  FORM_TIMED_OUT_MESSAGE,
  useFormTimeout,
} from "../../../_hooks/useFormTimeout";
import { useObjectUrlCleanup } from "../../../_hooks/useObjectUrlCleanup";
import StaffMemberEditor from "./StaffMemberEditor";
import StatusSection from "../contentForm/StatusSection";
import PublishDateField from "../contentForm/PublishDateField";
import SubmitProgressDialog from "../contentForm/SubmitProgressDialog";
import { releaseObjectUrl } from "../../../_lib/objectUrls";
import ConfirmDialog from "../../dialogs/ConfirmDialog";
import MessageDialog from "../../dialogs/MessageDialog";
import { validatePublishAt } from "../../../_lib/validation";
import { uploadPicked } from "../../../_lib/uploadImages";
import { withoutFieldErrors } from "../../../_lib/serverErrors";
import { publishAtPayload } from "../../../_lib/publishAt";
import {
  emptyMember,
  memberIsValid,
  memberObjectUrls,
  memberUploads,
  toProfilePayload,
  withStoredMember,
} from "../../../_lib/staffProfiles";
import { STAFF_PROFILE_PUBLISH_DATE_NOTE } from "../../../_lib/staffProfileFields";

import styles from "../../../_styling/postForm.module.css";

const STATUS_HELP =
  "Set a staff profile to published for it to be live on your website, or draft to save it and publish it at a later date.";

// frame: the website's Ability.frame for Staff Profiles. initialValues: staffProfileToFormValues of
// the profile being edited (edit only).
export default function StaffProfileForm({
  mode,
  websiteId,
  frame,
  initialValues,
  onSubmit,
  onSuccess,
  onClose,
}) {
  const isCreate = mode === "create";
  const [member, setMember] = useState(() => initialValues ?? emptyMember());
  // A new member is published unless switched to draft; Edit keeps the profile's own status,
  // changed only outside the form.
  const [status, setStatus] = useState(initialValues?.status ?? "published");
  const isDraft = status === "draft";
  const [publishDate, setPublishDate] = useState(
    initialValues?.publishDate ?? "",
  );
  const [publishDateTouched, setPublishDateTouched] = useState(false);
  // Whether anything changed since the form opened, so Edit only asks before closing once there is
  // something to lose.
  const [changed, setChanged] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [timedOut, setTimedOut] = useState(false);

  const releaseAll = useObjectUrlCleanup(memberObjectUrls(member));
  useFormTimeout(() => {
    releaseAll();
    setMember((current) => ({ ...current, photo: null, portfolio: [] }));
    setTimedOut(true);
  });

  const publishAtError =
    isDraft &&
    validatePublishAt(publishDate, {
      storedPublishAt: initialValues?.publishAt ?? null,
    });
  const isValid = memberIsValid(member) && !publishAtError;
  const fieldErrors = serverError?.fields ?? {};

  function changeMember(update) {
    setMember(update);
    setChanged(true);
  }

  function dropServerErrors(matches) {
    setServerError((current) => withoutFieldErrors(current, matches));
  }

  function changePublishDate(date) {
    setPublishDate(date);
    setChanged(true);
    dropServerErrors((path) => path === "publishAt");
  }

  // The X or Esc asks first once there is something to lose; Cancel on the Name step closes at
  // once.
  function requestCancel() {
    if (!changed) {
      onClose();
      return;
    }
    setConfirmingCancel(true);
  }

  // Uploads the member's picked files, then swaps their stored src and size in, the crops scaled,
  // into the form too, before any upload error is thrown, so a retry uploads only the rest.
  async function uploadNewFiles() {
    const picked = memberUploads(member);
    if (picked.length === 0) return member;
    const { storedBySrc, error } = await uploadPicked(
      { websiteId, kind: "staffProfile" },
      picked,
      setProgress,
    );
    picked
      .filter((image) => storedBySrc.has(image.src))
      .forEach((image) => releaseObjectUrl(image.src));
    setMember((current) => withStoredMember(current, storedBySrc, frame));
    if (error) throw error;
    return withStoredMember(member, storedBySrc, frame);
  }

  async function handleSubmit() {
    if (!isValid || submitting) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const payload = toProfilePayload(await uploadNewFiles());
      setProgress("Saving your staff profile…");
      const scheduling = publishAtPayload(status, publishDate);
      const profile = await onSubmit(
        isCreate
          ? { websiteId, ...payload, status, ...scheduling }
          : { ...payload, ...scheduling },
      );
      onSuccess(profile);
    } catch (err) {
      // Everything entered stays.
      setServerError({ message: err.message, fields: err.fields });
      setProgress(null);
      setSubmitting(false);
    }
  }

  function renderPublishDate() {
    return (
      <PublishDateField
        publishDate={publishDate}
        onChange={changePublishDate}
        onBlur={() => setPublishDateTouched(true)}
        message={
          (publishDateTouched && publishAtError) || fieldErrors.publishAt
        }
        note={STAFF_PROFILE_PUBLISH_DATE_NOTE}
      />
    );
  }

  if (timedOut) {
    return <MessageDialog message={FORM_TIMED_OUT_MESSAGE} onClose={onClose} />;
  }

  return (
    <>
      <StaffMemberEditor
        title={isCreate ? "Add a staff member" : "Edit Staff Profile"}
        frame={frame}
        member={member}
        onChange={changeMember}
        startAtName={isCreate}
        fieldErrors={fieldErrors}
        onServerFieldsChanged={dropServerErrors}
        onCancel={requestCancel}
        onNameCancel={onClose}
      >
        {isCreate && (
          <StatusSection
            help={STATUS_HELP}
            status={status}
            onChange={setStatus}
          >
            {renderPublishDate()}
          </StatusSection>
        )}
        {!isCreate && isDraft && (
          <div className={styles.statusSection}>
            <p className={styles.statusHeader}>Publish date</p>
            {renderPublishDate()}
          </div>
        )}
        <button
          type="button"
          disabled={!isValid || submitting}
          onClick={handleSubmit}
        >
          Submit
        </button>
        {serverError?.message && <p>{serverError.message}</p>}
      </StaffMemberEditor>
      {confirmingCancel && (
        <ConfirmDialog
          message={
            isCreate
              ? "Are you sure you want to cancel adding this staff member?"
              : "Are you sure you want to cancel your changes?"
          }
          confirmLabel={isCreate ? "Yes, cancel" : "Discard changes"}
          cancelLabel="Keep editing"
          onConfirm={onClose}
          onClose={() => setConfirmingCancel(false)}
        />
      )}
      {progress && <SubmitProgressDialog message={progress} />}
    </>
  );
}
