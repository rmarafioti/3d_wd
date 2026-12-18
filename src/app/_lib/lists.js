// lists: a list's move, shared by every list the site owner reorders with Move up / Move down (a
// post's body, a gallery's images, a portfolio, a member's links and the staff).

// The list with the item at index moved by offset (-1 up, 1 down).
export function moveItem(list, index, offset) {
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(index + offset, 0, item);
  return next;
}
