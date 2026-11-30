// StaffProfileTable (site owner): one website's staff on /dashboard, in the site owner's order, each
// member with its status pill and ⋮ menu, which also moves it up or down.

import Link from "next/link";

import Pill from "../../controls/Pill";
import RowActionsMenu from "./RowActionsMenu";
import { liveOnDate } from "../../../_lib/publishAt";
import { statusTone } from "../../../_lib/pillTones";

import styles from "../../../_styling/postTable.module.css";

// onMove(profile, offset): offset -1 (up) or 1 (down); the dashboard saves the whole new order.
export default function StaffProfileTable({
  staffProfiles,
  onStatusChange,
  onDelete,
  onMove,
}) {
  if (staffProfiles.length === 0)
    return <p>No staff yet. Use Create Staff Profiles to add your staff.</p>;

  return (
    <table className={`${styles.table} ${styles.stackedTable}`}>
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col" className={styles.statusColumn}>
            Status
          </th>
          <th scope="col" className={styles.liveOnColumn}>
            Live on
          </th>
          {/* Named for screen readers; the ⋮ buttons need no visible heading. */}
          <th scope="col" className={styles.actionsColumn}>
            <span className={styles.visuallyHidden}>Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {staffProfiles.map((profile, index) => (
          <tr key={profile.id}>
            <td data-label="Name" className={styles.wrapCell}>
              <Link href={`/dashboard/staffProfile/${profile.id}`}>
                {profile.name}
              </Link>
            </td>
            <td data-label="Status">
              <Pill label={profile.status} tone={statusTone(profile.status)} />
            </td>
            <td data-label="Live on">{liveOnDate(profile)}</td>
            {/* Positioned, so the menu's list opens from this cell's edges. */}
            <td className={styles.actionsCell}>
              <RowActionsMenu
                path={`/dashboard/staffProfile/${profile.id}`}
                name={profile.name}
                status={profile.status}
                onStatusChange={(status) => onStatusChange(profile, status)}
                onDelete={() => onDelete(profile)}
                onMoveUp={index > 0 ? () => onMove(profile, -1) : undefined}
                onMoveDown={
                  index < staffProfiles.length - 1
                    ? () => onMove(profile, 1)
                    : undefined
                }
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
