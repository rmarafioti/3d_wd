// faqFields: an FAQ's limits, its payload and Delete's confirmation, written only here.

// The limits match docs/api.md → Validation rules, FAQs: validation.js reads them.
export const MAX_QUESTION = 300;
export const MAX_ANSWER = 5000;
// A website's FAQs, and the backend's 409 past it, word for word, which the dashboard also shows
// once a website is full.
export const MAX_FAQS = 25;
export const FAQS_FULL_MESSAGE = `A website can have at most ${MAX_FAQS} FAQs.`;

// The question and answer in the contract's shape, built field by field, never spread from a response
// (docs/scaling.md §2). The answer is trimmed only at its ends, so its line breaks and formatting
// are kept as typed.
export function toFaqPayload({ question, answer }) {
  return { question: question.trim(), answer: answer.trim() };
}

// Delete's confirmation, the same on the FAQ page and the dashboard's ⋮ menu. Quoted, since a
// question has its own question mark. isLast: the website's only FAQ, whose section goes with it.
export function deleteFaqMessage(question, isLast) {
  if (isLast)
    return `Delete the FAQ "${question}"? This is your last FAQ, so your FAQs section will be deleted. You can restore it from Recently Deleted for 30 days, or start again with Create FAQs.`;
  return `Delete the FAQ "${question}"? It will be removed from your dashboard and your website. You can restore it from Recently Deleted for 30 days.`;
}
