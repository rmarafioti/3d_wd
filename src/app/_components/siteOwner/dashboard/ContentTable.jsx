// ContentTable (site owner): a website's posts, galleries, staff or FAQs on /dashboard, a row each
// with its ⋮ menu. The dashboard owns the requests behind the callbacks, and the delete's confirmation.

import Link from "next/link";

import Pill from "../../controls/Pill";
import RowActionsMenu from "./RowActionsMenu";
import { liveOnDate } from "../../../_lib/publishAt";
import { statusTone } from "../../../_lib/pillTones";

import styles from "../../../_styling/postTable.module.css";

export const STATUS_COLUMN = {
  header: "Status",
  className: styles.statusColumn,
  render: (item) => <Pill label={item.status} tone={statusTone(item.status)} />,
};

export const LIVE_ON_COLUMN = {
  header: "Live on",
  className: styles.liveOnColumn,
  render: liveOnDate,
};

// The item's name, linked to its own page.
export function nameColumn(header, { path, nameKey }) {
  return {
    header,
    wraps: true,
    render: (item) => <Link href={`${path}/${item.id}`}>{item[nameKey]}</Link>,
  };
}

// columns: { header, className (the heading's width), wraps, render(item) }, left to right. path:
// the items' pages ("/dashboard/post"). nameKey: the field that names an item ("postName").
// onMove(item, offset), only for a list the site owner orders: offset -1 (up) or 1 (down).
export default function ContentTable({
  items,
  columns,
  path,
  nameKey,
  emptyText,
  onStatusChange,
  onDelete,
  onMove,
}) {
  if (items.length === 0) return <p>{emptyText}</p>;

  return (
    <table className={`${styles.table} ${styles.stackedTable}`}>
      <thead>
        <tr>
          {columns.map(({ header, className }) => (
            <th key={header} scope="col" className={className}>
              {header}
            </th>
          ))}
          {/* Named for screen readers; the ⋮ buttons need no visible heading. */}
          <th scope="col" className={styles.actionsColumn}>
            <span className="visuallyHidden">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((item, index) => {
          const canMoveUp = onMove && index > 0;
          const canMoveDown = onMove && index < items.length - 1;
          return (
            <tr key={item.id}>
              {columns.map(({ header, wraps, render }) => (
                <td
                  key={header}
                  data-label={header}
                  className={wraps ? styles.wrapCell : undefined}
                >
                  {render(item)}
                </td>
              ))}
              {/* Positioned, so the menu's list opens from this cell's edges. */}
              <td className={styles.actionsCell}>
                <RowActionsMenu
                  path={`${path}/${item.id}`}
                  name={item[nameKey]}
                  status={item.status}
                  onStatusChange={(status) => onStatusChange(item, status)}
                  onDelete={() => onDelete(item)}
                  onMoveUp={canMoveUp ? () => onMove(item, -1) : undefined}
                  onMoveDown={canMoveDown ? () => onMove(item, 1) : undefined}
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
