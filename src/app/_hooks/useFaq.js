// useFaq(id) (site owner): GET /api/siteOwner/faqs/:id, returning { data, loading, error } plus
// update and setStatus, each storing the Faq the API returns.

"use client";

import { useContentItem } from "./useContentItem";

export function useFaq(id) {
  // update's payload: { question, answer }. An FAQ has no publish date.
  const { data, loading, error, update, setStatus } = useContentItem(
    "faqs",
    id,
  );
  return { data, loading, error, update, setStatus };
}
