// useStaffProfiles (site owner): a staff profile's mutations, createStaff (Create Staff Profiles,
// several at once), create, setStatus, remove and setOrder. It fetches nothing; the caller
// refetches the websites, which carry each website's staff profiles.

"use client";

import { useCallback } from "react";
import { apiFetch } from "../_lib/apiFetch";

function profilePath(id) {
  return `/api/siteOwner/staffProfiles/${encodeURIComponent(id)}`;
}

export function useStaffProfiles() {
  // payload: { websiteId, status, publishAt?, profiles: [...] }, saved all or none. Returns the
  // created StaffProfiles in order. Throws the ApiError on failure.
  const createStaff = useCallback(
    (payload) =>
      apiFetch("/api/siteOwner/staffProfiles/batch", {
        method: "POST",
        body: payload,
      }),
    [],
  );

  // payload: { websiteId, name, bio, email, emailText, photo, links, status, publishAt?,
  // portfolio }. Returns the created StaffProfile. Throws the ApiError on failure.
  const create = useCallback(
    (payload) =>
      apiFetch("/api/siteOwner/staffProfiles", {
        method: "POST",
        body: payload,
      }),
    [],
  );

  // status: "published" or "draft". Returns the updated StaffProfile.
  const setStatus = useCallback(
    (id, status) =>
      apiFetch(`${profilePath(id)}/status`, {
        method: "PATCH",
        body: { status },
      }),
    [],
  );

  // A soft delete on the backend. Resolves once the API answers 204. Named remove because delete
  // is a reserved word.
  const remove = useCallback(
    (id) => apiFetch(profilePath(id), { method: "DELETE" }),
    [],
  );

  // ids: every one of the website's profiles, first to last. Returns the StaffProfileSummary list.
  const setOrder = useCallback(
    (websiteId, ids) =>
      apiFetch("/api/siteOwner/staffProfiles/order", {
        method: "PATCH",
        body: { websiteId, ids },
      }),
    [],
  );

  return { createStaff, create, setStatus, remove, setOrder };
}
