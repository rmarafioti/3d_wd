// usePosts (site owner): a post's mutations, create, setStatus and remove. It fetches nothing;
// the caller refetches the lists it affects.

"use client";

import { useContentMutations } from "./useContentMutations";

export function usePosts() {
  // create's payload: { websiteId, postName, header, slug, subHeader, postDate, status,
  // publishAt?, body }.
  const { create, setStatus, remove } = useContentMutations("posts");
  return { create, setStatus, remove };
}
