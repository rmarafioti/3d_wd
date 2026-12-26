// FaqBuilder (site owner): Create FAQs, a website's first FAQs in one SectionBuilder, each filled in
// one dialog and listed by its question.

"use client";

import PostStepDialog from "../contentForm/PostStepDialog";
import SectionBuilder from "../contentForm/SectionBuilder";
import FaqFields from "./FaqFields";
import {
  FAQS_FULL_MESSAGE,
  MAX_FAQS,
  toFaqPayload,
} from "../../../_lib/faqFields";
import { validateFaq } from "../../../_lib/validation";

const COPY = {
  title: "Create FAQs",
  sectionName: "FAQs",
  listHeading: "FAQs",
  addItem: "+ Add FAQ",
  full: FAQS_FULL_MESSAGE,
  statusHelp:
    "Set your FAQs to published for them to be live on your website, or draft to save them and publish them at a later date.",
  saving: "Saving your FAQs…",
  cancelSection: "Are you sure you want to cancel creating your FAQs?",
  cancelItem: "Are you sure you want to cancel adding this FAQ?",
  // Quoted, since a question has its own question mark.
  deleteItem: (question) =>
    `Are you sure you want to delete the FAQ "${question}"?`,
};

function emptyFaq() {
  return { key: crypto.randomUUID(), question: "", answer: "" };
}

function faqIsValid(faq) {
  return Object.keys(validateFaq(faq)).length === 0;
}

function renderFaqEditor({
  item,
  isNew,
  canInsert,
  fieldErrors,
  onChange,
  onServerFieldsChanged,
  onInsert,
  onCancel,
}) {
  function changeField(field, value) {
    onChange((current) => ({ ...current, [field]: value }));
    onServerFieldsChanged((path) => path === field);
  }

  return (
    <PostStepDialog
      key={item.key}
      title={isNew ? "Add an FAQ" : "Edit FAQ"}
      primaryLabel={isNew ? "Insert" : "Save"}
      primaryDisabled={!canInsert}
      onPrimary={onInsert}
      onCancel={onCancel}
    >
      <FaqFields
        question={item.question}
        answer={item.answer}
        onChange={changeField}
        fieldErrors={fieldErrors}
      />
    </PostStepDialog>
  );
}

// websites: those that have the FAQs ability and no FAQs yet. onSubmit: useFaqs().createMany;
// onRequest: useAbilities().request; onSuccess: SectionBuilder's.
export default function FaqBuilder(props) {
  return (
    <SectionBuilder
      {...props}
      kind="faqs"
      copy={COPY}
      field="faqs"
      maxItems={MAX_FAQS}
      emptyItem={emptyFaq}
      itemIsValid={faqIsValid}
      itemName={(faq) => faq.question.trim()}
      toItemPayload={toFaqPayload}
      renderEditor={renderFaqEditor}
    />
  );
}
