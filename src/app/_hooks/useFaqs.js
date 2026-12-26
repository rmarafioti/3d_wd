// useFaqs (site owner): an FAQ's mutations, createMany (Create FAQs), create, setStatus, remove and
// setOrder. It fetches nothing; the caller refetches the websites, which carry each website's FAQs.

"use client";

import { useContentMutations } from "./useContentMutations";

export function useFaqs() {
  // createMany's payload: { websiteId, status, faqs: [{ question, answer }] }. create's: { websiteId,
  // question, answer, status }.
  return useContentMutations("faqs");
}
