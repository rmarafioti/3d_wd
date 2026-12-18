// useNav: reads NavContext, returns { canCreateGallery, setCanCreateGallery, staffLink,
// setStaffLink, unreadVersion, refreshUnread }.

"use client";

import { useContext } from "react";
import { NavContext } from "../_context/NavContext";

export function useNav() {
  return useContext(NavContext);
}
