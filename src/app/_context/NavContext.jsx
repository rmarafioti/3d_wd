// NavContext: what the Navbar needs from a dashboard, set by its layout and pages, since the Navbar
// sits in the root layout above the dashboards' own data. Starts empty and never fetches.

"use client";

import { createContext, useCallback, useState } from "react";

export const NavContext = createContext({
  siteOwnerLinks: [],
  setSiteOwnerLinks: () => {},
  unreadVersion: 0,
  refreshUnread: () => {},
});

export function NavProvider({ children }) {
  // The site owner's Create links (createLinks), which follow their websites' abilities. Empty
  // off the dashboard.
  const [siteOwnerLinks, setSiteOwnerLinks] = useState([]);
  // Bumped by a page once it marks an update or a thread read, so the mail badge fetches its count
  // again without a route change.
  const [unreadVersion, setUnreadVersion] = useState(0);
  const refreshUnread = useCallback(
    () => setUnreadVersion((version) => version + 1),
    [],
  );

  return (
    <NavContext.Provider
      value={{
        siteOwnerLinks,
        setSiteOwnerLinks,
        unreadVersion,
        refreshUnread,
      }}
    >
      {children}
    </NavContext.Provider>
  );
}
