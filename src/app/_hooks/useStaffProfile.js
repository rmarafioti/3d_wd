// useStaffProfile(id) (site owner): GET /api/siteOwner/staffProfiles/:id, returning
// { data, loading, error } plus update, setStatus and setPublishAt, each storing the StaffProfile
// the API returns.

"use client";

import { useCallback } from "react";
import { apiFetch } from "../_lib/apiFetch";
import { useApiResource } from "./useApiResource";
import { useStaffProfiles } from "./useStaffProfiles";

export function useStaffProfile(id) {
  const path = `/api/siteOwner/staffProfiles/${encodeURIComponent(id)}`;
  const { data, loading, error, setData } = useApiResource(path);
  // setStatus sends through useStaffProfiles, so the profile page and the dashboard share one
  // request.
  const { setStatus: sendStatus } = useStaffProfiles();

  // payload: the full edit form { name, bio, email, emailText, photo, links, publishAt?, portfolio
  // }.
  const update = useCallback(
    async (payload) => {
      const profile = await apiFetch(path, { method: "PATCH", body: payload });
      setData(profile);
      return profile;
    },
    [path, setData],
  );

  const setStatus = useCallback(
    async (status) => {
      const profile = await sendStatus(id, status);
      setData(profile);
      return profile;
    },
    [id, sendStatus, setData],
  );

  // A draft's publish date from the profile page: an ISO instant, or null to clear it.
  const setPublishAt = useCallback(
    async (publishAt) => {
      const profile = await apiFetch(`${path}/publishAt`, {
        method: "PATCH",
        body: { publishAt },
      });
      setData(profile);
      return profile;
    },
    [path, setData],
  );

  return { data, loading, error, update, setStatus, setPublishAt };
}
