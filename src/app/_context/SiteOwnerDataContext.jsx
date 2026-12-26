// SiteOwnerDataContext: the site owner's websites (useWebsites), fetched once by the dashboard
// layout and shared by everything under /dashboard.

"use client";

import { createContext, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useWebsites } from "../_hooks/useWebsites";
import { useNav } from "../_hooks/useNav";
import { createLinks } from "../_lib/createLinks";

export const SiteOwnerDataContext = createContext(null);

export function SiteOwnerDataProvider({ children }) {
  const websites = useWebsites();
  const { refetch } = websites;
  const { setSiteOwnerLinks } = useNav();
  const pathname = usePathname();
  // The first page fetches through useWebsites itself; only a later arrival on /dashboard refetches.
  const arrived = useRef(false);

  // The layout stays mounted across /dashboard pages, so returning to /dashboard fetches again: a
  // post, gallery, staff profile or FAQ changed or deleted on its own page shows as it is, the list
  // keeping its rows.
  useEffect(() => {
    if (!arrived.current) {
      arrived.current = true;
      return;
    }
    if (pathname === "/dashboard") refetch();
  }, [pathname, refetch]);

  // The Navbar sits above the dashboards, so it gets its Create links through NavContext.
  const { data } = websites;
  useEffect(() => {
    setSiteOwnerLinks(createLinks(data ?? []));
  }, [data, setSiteOwnerLinks]);
  // Leaving the dashboard (signing out) takes the links away with it.
  useEffect(() => () => setSiteOwnerLinks([]), [setSiteOwnerLinks]);

  return (
    <SiteOwnerDataContext.Provider value={websites}>
      {children}
    </SiteOwnerDataContext.Provider>
  );
}
