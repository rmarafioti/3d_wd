// useGalleries (site owner): a gallery's mutations, create, setStatus, remove, request and
// editRequest. It fetches nothing; the caller refetches the list it affects.

"use client";

import { useCallback } from "react";
import { apiFetch } from "../_lib/apiFetch";
import { contentPath, useContentMutations } from "./useContentMutations";

export function useGalleries() {
  // create's payload: { websiteId, galleryName, title, copy, status, publishAt?, images }.
  const { create, setStatus, remove } = useContentMutations("galleries");

  // The gallery's request form: where on the website it should appear. Returns the updated
  // Gallery. Throws the ApiError on failure.
  const request = useCallback(
    (id, requestNote) =>
      apiFetch(`${contentPath("galleries", id)}/request`, {
        method: "POST",
        body: { requestNote },
      }),
    [],
  );

  // A change of mind: edits the gallery's request form already sent, which puts the gallery's
  // placement back to requested. Returns the updated Gallery. Throws the ApiError on failure.
  const editRequest = useCallback(
    (id, requestNote) =>
      apiFetch(`${contentPath("galleries", id)}/request`, {
        method: "PATCH",
        body: { requestNote },
      }),
    [],
  );

  return { create, setStatus, remove, request, editRequest };
}
