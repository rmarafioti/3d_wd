// FaqFields (site owner): an FAQ's question and answer, shared by FaqForm (one saved FAQ) and
// FaqBuilder (a website's first FAQs).

"use client";

import { useState } from "react";
import TextField from "../../fields/TextField";
import ParagraphField from "../../formatting/ParagraphField";
import { validateFaq } from "../../../_lib/validation";
import { MAX_ANSWER, MAX_QUESTION } from "../../../_lib/faqFields";

// onChange(field, value); fieldErrors: the backend's messages for this FAQ.
export default function FaqFields({
  question,
  answer,
  onChange,
  fieldErrors = {},
}) {
  // The question's own message shows once it has been left; the answer's is ParagraphField's.
  const [touched, setTouched] = useState(false);
  const errors = validateFaq({ question, answer });

  return (
    <>
      <TextField
        label="Question"
        max={MAX_QUESTION}
        value={question}
        onChange={(value) => onChange("question", value)}
        onBlur={() => setTouched(true)}
        message={(touched && errors.question) || fieldErrors.question}
      />
      <ParagraphField
        name="answer"
        label="Answer"
        max={MAX_ANSWER}
        value={{ text: answer }}
        onChange={({ text }) => onChange("answer", text)}
        serverError={fieldErrors.answer}
      />
    </>
  );
}
