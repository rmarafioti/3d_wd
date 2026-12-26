// Recently Deleted page (site owner): posts, galleries, staff profiles, FAQs and mail deleted in the
// last 30 days, with Restore. A Client Component, since per-user data is only ever fetched client-side.

"use client";

import { useSiteOwnerData } from "../../_hooks/useSiteOwnerData";
import { useNav } from "../../_hooks/useNav";
import RecentlyDeleted from "../../_components/recentlyDeleted/RecentlyDeleted";

// The deleted types that live in a website, which the websites list shows again once restored.
const WEBSITE_TYPES = ["post", "gallery", "staffProfile", "faq"];

export default function RecentlyDeletedPage() {
  const websites = useSiteOwnerData();
  const { refreshUnread } = useNav();

  // restored: [{ type, id }]. A restored post, gallery, staff profile or FAQ is back in the websites the
  // dashboard and the Abilities aside read; restored mail may be unread, so the mail icon counts
  // again.
  function handleRestored(restored) {
    const types = restored.map((item) => item.type);
    if (types.some((type) => WEBSITE_TYPES.includes(type))) websites.refetch();
    if (types.includes("update") || types.includes("thread")) refreshUnread();
  }

  return (
    <RecentlyDeleted
      role="site_owner"
      showWebsite={websites.data?.length > 1}
      onRestored={handleRestored}
    />
  );
}
