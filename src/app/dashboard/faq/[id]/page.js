// Single FAQ page: the question and its answer, its Published switch, Edit FAQ and Delete FAQ.
// A Client Component on purpose: per-user data is only ever fetched client-side.

"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useFaq } from "../../../_hooks/useFaq";
import { useFaqs } from "../../../_hooks/useFaqs";
import { useSiteOwnerData } from "../../../_hooks/useSiteOwnerData";
import { useContentPage } from "../../../_hooks/useContentPage";
import { deleteFaqMessage } from "../../../_lib/faqFields";
import FaqForm from "../../../_components/siteOwner/faqs/FaqForm";
import ContentStatus from "../../../_components/siteOwner/contentForm/ContentStatus";
import ContentTimestamps from "../../../_components/siteOwner/contentForm/ContentTimestamps";
import ContentActions from "../../../_components/siteOwner/contentForm/ContentActions";
import FormattedText from "../../../_components/formatting/FormattedText";

import styles from "../../../_styling/postPage.module.css";

export default function FaqPage() {
  const { id } = useParams();
  const { data: faq, loading, error, update, setStatus } = useFaq(id);
  const { remove } = useFaqs();
  // The dashboard layout's websites: whether this is the website's last FAQ.
  const websites = useSiteOwnerData();
  const page = useContentPage({
    path: `/dashboard/faq/${id}`,
    setStatus,
    remove: () => remove(id),
  });

  if (error?.status === 404) {
    return (
      <>
        <p>FAQ not found.</p>
        <Link href="/dashboard">Back to dashboard</Link>
      </>
    );
  }
  if (error) return <p>{error.message}</p>;
  if (loading) return <p>Loading…</p>;

  const website = websites.data?.find((item) => item.id === faq.websiteId);
  const isLast = website?.faqs.length === 1;

  return (
    <article>
      <section className={styles.postPage}>
        <p>Website: {faq.websiteName}</p>
        <h1>Question: {faq.question}</h1>
        <ContentStatus
          status={faq.status}
          pending={page.statusPending}
          onChange={page.changeStatus}
        />

        <div className={styles.bodySection}>
          <h2 className={styles.key}>Answer</h2>
          <FormattedText text={faq.answer} className={styles.bodyParagraph} />
        </div>

        <ContentTimestamps
          createdAt={faq.createdAt}
          updatedAt={faq.updatedAt}
        />

        <ContentActions
          noun="FAQ"
          deletePending={page.deletePending}
          onEdit={() => page.setEditing(true)}
          onDelete={() => page.setConfirmingDelete(true)}
          confirmingDelete={page.confirmingDelete}
          deleteMessage={deleteFaqMessage(faq.question, isLast)}
          onConfirmDelete={page.deleteItem}
          onCancelDelete={() => page.setConfirmingDelete(false)}
          message={page.message}
          onMessageClose={() => page.setMessage(null)}
        />

        {page.editing && (
          <FaqForm
            mode="edit"
            faq={faq}
            onSubmit={update}
            // No success dialog: useFaq already holds the API's updated copy.
            onSuccess={() => page.setEditing(false)}
            onClose={() => page.setEditing(false)}
          />
        )}
      </section>
    </article>
  );
}
