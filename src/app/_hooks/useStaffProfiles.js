// useStaffProfiles (site owner): a staff profile's mutations, createMany (Create Staff Profiles),
// create, setStatus, remove and setOrder. It fetches nothing; the caller refetches the websites,
// which carry each website's staff profiles.

"use client";

import { useContentMutations } from "./useContentMutations";

export function useStaffProfiles() {
  // createMany's payload: { websiteId, status, publishAt?, profiles: [...] }. create's: { websiteId,
  // name, bio, email, emailText, photo, links, status, publishAt?, portfolio }.
  return useContentMutations("staffProfiles");
}
