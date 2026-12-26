// FaqTable (site owner): one website's FAQs on /dashboard, in the site owner's order.

import ContentTable, { STATUS_COLUMN, nameColumn } from "./ContentTable";

const FAQ = { path: "/dashboard/faq", nameKey: "question" };

// No Live on: an FAQ has no publish date.
const COLUMNS = [nameColumn("Question", FAQ), STATUS_COLUMN];

export default function FaqTable({ faqs, onStatusChange, onDelete, onMove }) {
  return (
    <ContentTable
      {...FAQ}
      items={faqs}
      columns={COLUMNS}
      emptyText="No FAQs yet. Use Create FAQs to add them."
      onStatusChange={onStatusChange}
      onDelete={onDelete}
      onMove={onMove}
    />
  );
}
