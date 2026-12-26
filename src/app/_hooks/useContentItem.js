// useContentItem(resource, id) (site owner): one post, gallery, staff profile or FAQ, behind usePost,
// useGallery, useStaffProfile and useFaq; components never call it directly.

"use client";

import { useCallback } from "react";
import { apiFetch } from "../_lib/apiFetch";
import { useApiResource } from "./useApiResource";
import { contentPath, useContentMutations } from "./useContentMutations";

// Returns { data, loading, error } plus update, setStatus and setPublishAt, each storing the item
// the API returns, so the page needs no second request, and saveWith, for a mutation of one
// resource's own. Each throws the ApiError on failure.
export function useContentItem(resource, id) {
  const path = contentPath(resource, id);
  const { data, loading, error, setData } = useApiResource(path);
  // The dashboard's ⋮ menu sends its status change through the same request.
  const { setStatus: sendStatus } = useContentMutations(resource);

  // Stores and returns the item a request resolves to.
  const saveWith = useCallback(
    async (request) => {
      const item = await request;
      setData(item);
      return item;
    },
    [setData],
  );

  // payload: the full edit form.
  const update = useCallback(
    (payload) => saveWith(apiFetch(path, { method: "PATCH", body: payload })),
    [path, saveWith],
  );

  // status: "published" (the Published switch on) or "draft" (off).
  const setStatus = useCallback(
    (status) => saveWith(sendStatus(id, status)),
    [id, saveWith, sendStatus],
  );

  // A draft's publish date from its page: an ISO instant, or null to clear it.
  const setPublishAt = useCallback(
    (publishAt) =>
      saveWith(
        apiFetch(`${path}/publishAt`, { method: "PATCH", body: { publishAt } }),
      ),
    [path, saveWith],
  );

  return { data, loading, error, update, setStatus, setPublishAt, saveWith };
}
