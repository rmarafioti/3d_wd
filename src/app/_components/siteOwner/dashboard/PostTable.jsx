// PostTable (site owner): one website's posts on /dashboard, newest first.

import ContentTable, {
  LIVE_ON_COLUMN,
  STATUS_COLUMN,
  nameColumn,
} from "./ContentTable";

import styles from "../../../_styling/postTable.module.css";

const POST = { path: "/dashboard/post", nameKey: "postName" };

const COLUMNS = [
  // Created, not the optional Post Date: every post has one, and Post Date is only what the site
  // owner shows on their website.
  {
    header: "Created",
    className: styles.createdColumn,
    render: (post) => new Date(post.createdAt).toLocaleDateString(),
  },
  nameColumn("Post Name", POST),
  STATUS_COLUMN,
  LIVE_ON_COLUMN,
];

export default function PostTable({ posts, onStatusChange, onDelete }) {
  return (
    <ContentTable
      {...POST}
      items={posts}
      columns={COLUMNS}
      emptyText="No posts yet."
      onStatusChange={onStatusChange}
      onDelete={onDelete}
    />
  );
}
