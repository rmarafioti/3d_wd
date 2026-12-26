// moveMenuItems: the Move up / Move down entries of a ⋮ menu in a form's ordered list (a post's body,
// a gallery's images, a member's links, a section's items).

import { GoChevronDown, GoChevronUp } from "react-icons/go";

// name: the item's name for screen readers ("image 2"); index: its place among the list's count;
// onMove(offset): -1 up, 1 down. The first can't move up, nor the last down. The menu stays open, so
// an item can move several places.
export function moveMenuItems({ name, index, count, onMove }) {
  const items = [];
  if (index > 0) {
    items.push({
      label: `Move ${name} up`,
      title: "Move up",
      Icon: GoChevronUp,
      keepOpen: true,
      onClick: () => onMove(-1),
    });
  }
  if (index < count - 1) {
    items.push({
      label: `Move ${name} down`,
      title: "Move down",
      Icon: GoChevronDown,
      keepOpen: true,
      onClick: () => onMove(1),
    });
  }
  return items;
}
