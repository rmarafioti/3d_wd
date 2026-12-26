// usePost(id) (site owner): GET /api/siteOwner/posts/:id, returning { data, loading, error } plus
// update, setStatus and setPublishAt, each storing the Post the API returns.

"use client";

import { useContentItem } from "./useContentItem";

export function usePost(id) {
  // update's payload: { postName, header, subHeader, postDate, publishAt?, body }.
  const { data, loading, error, update, setStatus, setPublishAt } =
    useContentItem("posts", id);
  return { data, loading, error, update, setStatus, setPublishAt };
}
