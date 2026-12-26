// GalleryTable (site owner): one website's galleries on /dashboard, each with its code and its
// placement pill.

import Pill from "../../controls/Pill";
import ContentTable, {
  LIVE_ON_COLUMN,
  STATUS_COLUMN,
  nameColumn,
} from "./ContentTable";
import { placementTone } from "../../../_lib/abilities";

import styles from "../../../_styling/postTable.module.css";

const GALLERY = { path: "/dashboard/gallery", nameKey: "galleryName" };

// No Created column, so the table keeps the post table's width on a phone.
const COLUMNS = [
  nameColumn("Gallery Name", GALLERY),
  // The slug, so the site owner can say which gallery goes where; the word is never shown.
  {
    header: "Gallery Code",
    className: styles.slugColumn,
    wraps: true,
    render: (gallery) => gallery.slug,
  },
  STATUS_COLUMN,
  LIVE_ON_COLUMN,
  // Once its request form was sent, as on the gallery page: requested until the admin sets it
  // live. Empty before then.
  {
    header: "Placement",
    className: styles.placementColumn,
    render: (gallery) =>
      gallery.requestedAt &&
      gallery.placement && (
        <Pill
          label={gallery.placement}
          tone={placementTone(gallery.placement)}
        />
      ),
  },
];

export default function GalleryTable({ galleries, onStatusChange, onDelete }) {
  return (
    <ContentTable
      {...GALLERY}
      items={galleries}
      columns={COLUMNS}
      emptyText="No galleries yet."
      onStatusChange={onStatusChange}
      onDelete={onDelete}
    />
  );
}
