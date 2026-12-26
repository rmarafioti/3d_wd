// useGallery(id) (site owner): GET /api/siteOwner/galleries/:id, returning { data, loading, error }
// plus update, setStatus, setPublishAt and editRequest, each storing the Gallery the API returns.

"use client";

import { useCallback } from "react";
import { useContentItem } from "./useContentItem";
import { useGalleries } from "./useGalleries";

export function useGallery(id) {
  // update's payload: { galleryName, title, copy, publishAt?, images }.
  const { data, loading, error, update, setStatus, setPublishAt, saveWith } =
    useContentItem("galleries", id);
  const { editRequest: sendEditRequest } = useGalleries();

  // A change of mind about where the gallery goes, once its request form was sent. Returns the
  // updated Gallery.
  const editRequest = useCallback(
    (requestNote) => saveWith(sendEditRequest(id, requestNote)),
    [id, saveWith, sendEditRequest],
  );

  return { data, loading, error, update, setStatus, setPublishAt, editRequest };
}
