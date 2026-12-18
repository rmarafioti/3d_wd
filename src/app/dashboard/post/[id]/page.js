// Single post page: the post's details, its Published switch, Edit Post and Delete Post.
// A Client Component on purpose: per-user data is only ever fetched client-side.

"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { usePost } from "../../../_hooks/usePost";
import { usePosts } from "../../../_hooks/usePosts";
import { useContentPage } from "../../../_hooks/useContentPage";
import {
  deletePostMessage,
  POST_PUBLISH_DATE_NOTE,
  SLUG_READ_ONLY_NOTE,
} from "../../../_lib/postFields";
import PostForm, {
  postToFormValues,
} from "../../../_components/siteOwner/posts/PostForm";
import ContentStatus from "../../../_components/siteOwner/contentForm/ContentStatus";
import ContentTimestamps from "../../../_components/siteOwner/contentForm/ContentTimestamps";
import ContentActions from "../../../_components/siteOwner/contentForm/ContentActions";
import FormattedText from "../../../_components/formatting/FormattedText";

import styles from "../../../_styling/postPage.module.css";

export default function PostPage() {
  const { id } = useParams();
  const {
    data: post,
    loading,
    error,
    update,
    setStatus,
    setPublishAt,
  } = usePost(id);
  const { remove } = usePosts();
  const page = useContentPage({
    path: `/dashboard/post/${id}`,
    setStatus,
    remove: () => remove(id),
  });

  if (error?.status === 404) {
    return (
      <>
        <p>Post not found.</p>
        <Link href="/dashboard">Back to dashboard</Link>
      </>
    );
  }
  if (error) return <p>{error.message}</p>;
  if (loading) return <p>Loading…</p>;

  return (
    <article>
      <section className={styles.postPage}>
        <p>Website: {post.websiteName}</p>
        <h1>Post Name: {post.postName}</h1>
        <ContentStatus
          status={post.status}
          publishAt={post.publishAt}
          pending={page.statusPending}
          onChange={page.changeStatus}
          onPublishAtSave={setPublishAt}
          publishDateNote={POST_PUBLISH_DATE_NOTE}
        />

        <dl>
          <dt className={styles.key}>Post Date:</dt>
          <dd>{post.postDate ?? "None"}</dd>
          <dt className={styles.key}>Header:</dt>
          <dd>{post.header ?? "None"}</dd>
          <dt className={styles.key}>
            Web address:{" "}
            <i className={styles.slugNote}>*{SLUG_READ_ONLY_NOTE}</i>
          </dt>
          <dd>{post.slug}</dd>
          <dt className={styles.key}>Sub Header:</dt>
          <dd>{post.subHeader ?? "None"}</dd>
        </dl>

        <div className={styles.bodySection}>
          <h2 className={styles.key}>Body</h2>
          {/* Elements have no id and this list is read-only, so the index is a stable key. */}
          {post.body.map((element, index) =>
            element.type === "paragraph" ? (
              // pre-line keeps the line breaks the site owner typed (docs/api.md → Shapes);
              // FormattedText draws its bold, italic and links.
              <p
                key={index}
                className={styles.bodyParagraph}
                style={{ whiteSpace: "pre-line" }}
              >
                <FormattedText text={element.text} />
              </p>
            ) : (
              // Unoptimized, at its stored size: Cloudinary has already scaled it to fit 2500 ×
              // 2500, and no next.config host list is needed.
              <figure key={index} className={styles.postImage}>
                <Image
                  src={element.image.src}
                  width={element.image.width}
                  height={element.image.height}
                  alt={element.image.altText}
                  unoptimized
                />
                {/* The image's alt already gives screen readers this text. */}
                <figcaption aria-hidden="true">
                  <span className={styles.key}>Alt Text:</span>{" "}
                  {element.image.altText}
                </figcaption>
              </figure>
            ),
          )}
        </div>

        <ContentTimestamps
          createdAt={post.createdAt}
          updatedAt={post.updatedAt}
        />

        <ContentActions
          noun="Post"
          deletePending={page.deletePending}
          onEdit={() => page.setEditing(true)}
          onDelete={() => page.setConfirmingDelete(true)}
          confirmingDelete={page.confirmingDelete}
          deleteMessage={deletePostMessage(post.postName)}
          onConfirmDelete={page.deleteItem}
          onCancelDelete={() => page.setConfirmingDelete(false)}
          message={page.message}
          onMessageClose={() => page.setMessage(null)}
        />

        {page.editing && (
          <PostForm
            mode="edit"
            websiteId={post.websiteId}
            initialValues={postToFormValues(post)}
            onSubmit={update}
            // No success dialog: usePost already holds the API's updated copy, so the page shows
            // the edit as the form closes.
            onSuccess={() => page.setEditing(false)}
            onClose={() => page.setEditing(false)}
          />
        )}
      </section>
    </article>
  );
}
