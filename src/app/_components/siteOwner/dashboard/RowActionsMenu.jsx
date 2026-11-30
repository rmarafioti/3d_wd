// RowActionsMenu (site owner): a post, gallery or staff profile row's ⋮ menu on /dashboard, with
// shortcuts to what its own page offers, and a staff profile's moves. The dashboard owns the
// requests and the delete's confirmation.

"use client";

import { GoChevronDown, GoChevronUp } from "react-icons/go";
import ActionsMenu from "../../controls/ActionsMenu";

// path: the row's own page (/dashboard/post/{id}, /dashboard/gallery/{id} or
// /dashboard/staffProfile/{id}). name: its post, gallery or staff profile name. onStatusChange
// (nextStatus) and onDelete() are bound to the row by the table, and onMoveUp / onMoveDown, given
// only where the row can move, by a table the site owner orders.
export default function RowActionsMenu({
  path,
  name,
  status,
  onStatusChange,
  onDelete,
  onMoveUp,
  onMoveDown,
}) {
  const isPublished = status === "published";
  const items = [
    { label: "View", href: path },
    { label: "Edit", href: `${path}?edit=1` },
    ...(onMoveUp
      ? [
          {
            label: `Move ${name} up`,
            title: "Move up",
            Icon: GoChevronUp,
            onClick: onMoveUp,
          },
        ]
      : []),
    ...(onMoveDown
      ? [
          {
            label: `Move ${name} down`,
            title: "Move down",
            Icon: GoChevronDown,
            onClick: onMoveDown,
          },
        ]
      : []),
    // Worded to match the table's Status column.
    {
      label: isPublished ? "Status to draft" : "Status to publish",
      onClick: () => onStatusChange(isPublished ? "draft" : "published"),
    },
    { label: "Delete", onClick: onDelete },
  ];

  return (
    <ActionsMenu
      label={`Actions for ${name}`}
      items={items}
      phoneLabel="Actions"
    />
  );
}
