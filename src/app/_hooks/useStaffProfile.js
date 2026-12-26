// useStaffProfile(id) (site owner): GET /api/siteOwner/staffProfiles/:id, returning
// { data, loading, error } plus update, setStatus and setPublishAt, each storing the StaffProfile
// the API returns.

"use client";

import { useContentItem } from "./useContentItem";

export function useStaffProfile(id) {
  // update's payload: { name, bio, email, emailText, photo, links, publishAt?, portfolio }.
  const { data, loading, error, update, setStatus, setPublishAt } =
    useContentItem("staffProfiles", id);
  return { data, loading, error, update, setStatus, setPublishAt };
}
