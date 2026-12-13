// Single post page: the post's details, its Published switch, Edit Post and Delete Post.
// A Client Component on purpose: per-user data is only ever fetched client-side.

"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { usePost } from "../../../_hooks/usePost";
import { usePosts } from "../../../_hooks/usePosts";
import {
  deletePostMessage,
  POST_PUBLISH_DATE_NOTE,
  SLUG_READ_ONLY_NOTE,
} from "../../../_lib/postFields";
import { statusTone } from "../../../_lib/pillTones";
import PostForm, {
  postToFormValues,
} from "../../../_components/siteOwner/posts/PostForm";
import MessageDialog from "../../../_components/dialogs/MessageDialog";
import ConfirmDialog from "../../../_components/dialogs/ConfirmDialog";
import Toggle from "../../../_components/controls/Toggle";
import Pill from "../../../_components/controls/Pill";
import PublishDateEditor from "../../../_components/siteOwner/contentForm/PublishDateEditor";
import FormattedText from "../../../_components/formatting/FormattedText";

import styles from "../../../_styling/postPage.module.css";

export default function PostPage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    data: post,
    loading,
    error,
    update,
    setStatus,
    setPublishAt,
  } = usePost(id);
  const { remove } = usePosts();

  // ?edit=1 (the ⋮ menu's Edit) opens the form; it shows once the post has loaded.
  const openEditOnLoad = searchParams.get("edit") === "1";
  const [editing, setEditing] = useState(openEditOnLoad);
  const [statusPending, setStatusPending] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deletePending, setDeletePending] = useState(false);
  // The open error dialog's text: a failed status change or delete. Closing it leaves the post on
  // screen as it was.
  const [message, setMessage] = useState(null);

  // Drops ?edit=1 from the address once read, so a refresh or Back doesn't reopen the form.
  useEffect(() => {
    if (openEditOnLoad) router.replace(`/dashboard/post/${id}`);
  }, [openEditOnLoad, router, id]);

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

  // usePost stores the API's Post on success, which moves the pill and the switch together.
  async function changeStatus(published) {
    setStatusPending(true);
    try {
      await setStatus(published ? "published" : "draft");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setStatusPending(false);
    }
  }

  // The confirm dialog closes first; Delete Post reads "Deleting…" while the request is in flight.
  // Back on /dashboard the layout fetches the websites again, so the deleted post isn't listed.
  async function deletePost() {
    setConfirmingDelete(false);
    setDeletePending(true);
    try {
      await remove(id);
      router.push("/dashboard");
    } catch (err) {
      setDeletePending(false);
      setMessage(err.message);
    }
  }

  return (
    <article>
      <section className={styles.postPage}>
        <p>Website: {post.websiteName}</p>
        <h1>Post Name: {post.postName}</h1>
        <div className={styles.statusRow}>
          <Pill
            label={post.status}
            tone={statusTone(post.status)}
            className={styles.statusPill}
          />
          <Toggle
            label="Published"
            statusColors
            offLabel="draft"
            onLabel="published"
            checked={post.status === "published"}
            disabled={statusPending}
            onChange={changeStatus}
          />
        </div>
        {/* Keyed on the saved date, so a save (or the switch clearing it) starts the field afresh. */}
        {post.status === "draft" && (
          <PublishDateEditor
            key={post.publishAt ?? "none"}
            publishAt={post.publishAt}
            onSave={setPublishAt}
            note={POST_PUBLISH_DATE_NOTE}
          />
        )}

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

        <div className={styles.timeStampSection}>
          <p>
            <span className={styles.key}>Created:</span>{" "}
            {new Date(post.createdAt).toLocaleString()}
          </p>
          <p>
            <span className={styles.key}>Last updated:</span>{" "}
            {new Date(post.updatedAt).toLocaleString()}
          </p>
        </div>

        <div className={styles.actionRow}>
          <button
            type="button"
            disabled={deletePending}
            onClick={() => setEditing(true)}
          >
            Edit Post
          </button>
          <button
            type="button"
            disabled={deletePending}
            onClick={() => setConfirmingDelete(true)}
          >
            {deletePending ? "Deleting…" : "Delete Post"}
          </button>
        </div>

        {editing && (
          <PostForm
            mode="edit"
            websiteId={post.websiteId}
            initialValues={postToFormValues(post)}
            onSubmit={update}
            // No success dialog: usePost already holds the API's updated copy, so the page shows
            // the edit as the form closes.
            onSuccess={() => setEditing(false)}
            onClose={() => setEditing(false)}
          />
        )}
        {confirmingDelete && (
          <ConfirmDialog
            message={deletePostMessage(post.postName)}
            confirmLabel="Delete Post"
            onConfirm={deletePost}
            onClose={() => setConfirmingDelete(false)}
          />
        )}
        {message && (
          <MessageDialog message={message} onClose={() => setMessage(null)} />
        )}
      </section>
    </article>
  );
}
