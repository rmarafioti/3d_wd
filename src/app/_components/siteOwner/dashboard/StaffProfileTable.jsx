// StaffProfileTable (site owner): one website's staff on /dashboard, in the site owner's order.

import ContentTable, {
  LIVE_ON_COLUMN,
  STATUS_COLUMN,
  nameColumn,
} from "./ContentTable";

const STAFF_PROFILE = { path: "/dashboard/staffProfile", nameKey: "name" };

const COLUMNS = [
  nameColumn("Name", STAFF_PROFILE),
  STATUS_COLUMN,
  LIVE_ON_COLUMN,
];

export default function StaffProfileTable({
  staffProfiles,
  onStatusChange,
  onDelete,
  onMove,
}) {
  return (
    <ContentTable
      {...STAFF_PROFILE}
      items={staffProfiles}
      columns={COLUMNS}
      emptyText="No staff yet. Use Create Staff Profiles to add your staff."
      onStatusChange={onStatusChange}
      onDelete={onDelete}
      onMove={onMove}
    />
  );
}
