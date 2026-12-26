// useContentMutations(resource) (site owner): the writes posts, galleries, staff profiles and FAQs
// share, behind usePosts, useGalleries, useStaffProfiles and useFaqs; components never call it directly.

"use client";

import { useCallback } from "react";
import { apiFetch } from "../_lib/apiFetch";

export function contentPath(resource, id) {
  return `/api/siteOwner/${resource}/${encodeURIComponent(id)}`;
}

// resource: its name in the API's paths ("posts"). Each mutation throws the ApiError on failure.
export function useContentMutations(resource) {
  // payload: the full create form, with its websiteId. Returns the created item.
  const create = useCallback(
    (payload) =>
      apiFetch(`/api/siteOwner/${resource}`, { method: "POST", body: payload }),
    [resource],
  );

  // Only for a resource whose section is built once (staff profiles, FAQs): its first items, saved
  // all or none. Returns the created items in order.
  const createMany = useCallback(
    (payload) =>
      apiFetch(`/api/siteOwner/${resource}/batch`, {
        method: "POST",
        body: payload,
      }),
    [resource],
  );

  // status: "published" or "draft". Returns the updated item.
  const setStatus = useCallback(
    (id, status) =>
      apiFetch(`${contentPath(resource, id)}/status`, {
        method: "PATCH",
        body: { status },
      }),
    [resource],
  );

  // A soft delete on the backend. Resolves once the API answers 204. Named remove because delete
  // is a reserved word.
  const remove = useCallback(
    (id) => apiFetch(contentPath(resource, id), { method: "DELETE" }),
    [resource],
  );

  // Only for a resource the site owner orders. ids: every one of the website's items, first to
  // last. Returns their summaries in the new order.
  const setOrder = useCallback(
    (websiteId, ids) =>
      apiFetch(`/api/siteOwner/${resource}/order`, {
        method: "PATCH",
        body: { websiteId, ids },
      }),
    [resource],
  );

  return { create, createMany, setStatus, remove, setOrder };
}
