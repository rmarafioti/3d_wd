// FaqForm (site owner): one FAQ, "Add an FAQ" to a website that already has some (create) or Edit
// FAQ, in one dialog. The parent unmounts it in onClose or after onSuccess.

"use client";

import { useState } from "react";
import {
  FORM_TIMED_OUT_MESSAGE,
  useFormTimeout,
} from "../../../_hooks/useFormTimeout";
import PostStepDialog from "../contentForm/PostStepDialog";
import StatusSection from "../contentForm/StatusSection";
import FaqFields from "./FaqFields";
import ConfirmDialog from "../../dialogs/ConfirmDialog";
import MessageDialog from "../../dialogs/MessageDialog";
import { validateFaq } from "../../../_lib/validation";
import { toFaqPayload } from "../../../_lib/faqFields";

// websiteId: the website a new FAQ joins (create only). faq: the Faq being edited (edit only).
export default function FaqForm({
  mode,
  websiteId,
  faq,
  onSubmit,
  onSuccess,
  onClose,
}) {
  const isCreate = mode === "create";
  const initial = {
    question: faq?.question ?? "",
    answer: faq?.answer ?? "",
  };
  const [values, setValues] = useState(initial);
  // A new FAQ is published unless switched to draft; Edit's status is changed only on its page.
  const [status, setStatus] = useState("published");
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [timedOut, setTimedOut] = useState(false);

  useFormTimeout(() => setTimedOut(true));

  const isValid = Object.keys(validateFaq(values)).length === 0;
  const changed =
    values.question.trim() !== initial.question.trim() ||
    values.answer.trim() !== initial.answer.trim();
  // Edit waits for a change; a new FAQ is only valid once something is typed.
  const canSubmit = isValid && changed && !submitting;

  // Cancel or Esc asks first once there is something to lose.
  function requestCancel() {
    if (!changed) {
      onClose();
      return;
    }
    setConfirmingCancel(true);
  }

  async function handleSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const payload = toFaqPayload(values);
      onSuccess(
        await onSubmit(isCreate ? { websiteId, ...payload, status } : payload),
      );
    } catch (err) {
      // Everything typed stays in the form.
      setServerError({ message: err.message, fields: err.fields });
      setSubmitting(false);
    }
  }

  if (timedOut) {
    return <MessageDialog message={FORM_TIMED_OUT_MESSAGE} onClose={onClose} />;
  }

  return (
    <>
      <PostStepDialog
        title={isCreate ? "Add an FAQ" : "Edit FAQ"}
        primaryLabel={isCreate ? "Submit" : "Submit Edits"}
        primaryDisabled={!canSubmit}
        onPrimary={handleSubmit}
        onCancel={requestCancel}
      >
        <FaqFields
          question={values.question}
          answer={values.answer}
          onChange={(field, value) =>
            setValues((current) => ({ ...current, [field]: value }))
          }
          fieldErrors={serverError?.fields}
        />
        {isCreate && (
          <StatusSection
            help="Set an FAQ to published for it to be live on your website, or draft to save it and publish it at a later date."
            status={status}
            onChange={setStatus}
          />
        )}
        {serverError?.message && <p>{serverError.message}</p>}
      </PostStepDialog>
      {confirmingCancel && (
        <ConfirmDialog
          message={
            isCreate
              ? "Are you sure you want to cancel this FAQ?"
              : "Are you sure you want to cancel your changes?"
          }
          confirmLabel={isCreate ? "Yes, cancel" : "Discard changes"}
          cancelLabel="Keep editing"
          onConfirm={onClose}
          onClose={() => setConfirmingCancel(false)}
        />
      )}
    </>
  );
}
