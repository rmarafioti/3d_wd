// Single gallery view: a gallery's details, images and placement, with Edit, Delete and its
// Published switch. A Client Component on purpose: per-user data is only fetched client-side.

"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useGallery } from "../../../_hooks/useGallery";
import { useGalleries } from "../../../_hooks/useGalleries";
import { useSiteOwnerData } from "../../../_hooks/useSiteOwnerData";
import { useContentPage } from "../../../_hooks/useContentPage";
import GalleryForm, {
  galleryToFormValues,
} from "../../../_components/siteOwner/galleries/GalleryForm";
import Pill from "../../../_components/controls/Pill";
import ContentStatus from "../../../_components/siteOwner/contentForm/ContentStatus";
import ContentTimestamps from "../../../_components/siteOwner/contentForm/ContentTimestamps";
import ContentActions from "../../../_components/siteOwner/contentForm/ContentActions";
import GalleryImageGrid from "../../../_components/siteOwner/contentForm/GalleryImageGrid";
import AbilityRequestDialog from "../../../_components/siteOwner/abilities/AbilityRequestDialog";
import { galleryRequestCopy, placementTone } from "../../../_lib/abilities";
import {
  GALLERY_PUBLISH_DATE_NOTE,
  deleteGalleryMessage,
} from "../../../_lib/galleryFields";

import styles from "../../../_styling/postPage.module.css";

// Edit Gallery: the form, given the websites the dashboard layout fetched, so a name another
// gallery on this website has is refused before submit; the backend's 409 still catches the rest.
function EditGalleryForm({ gallery, onSubmit, onClose }) {
  const websites = useSiteOwnerData();
  return (
    <GalleryForm
      mode="edit"
      websites={websites.data ?? []}
      websiteId={gallery.websiteId}
      galleryId={gallery.id}
      initialValues={galleryToFormValues(gallery)}
      onSubmit={onSubmit}
      // No success dialog: useGallery already holds the API's updated copy, so the page shows the
      // edit as the form closes.
      onSuccess={onClose}
      onClose={onClose}
    />
  );
}

export default function GalleryPage() {
  const { id } = useParams();
  const {
    data: gallery,
    loading,
    error,
    update,
    setStatus,
    setPublishAt,
    editRequest,
  } = useGallery(id);
  const { remove } = useGalleries();

  const page = useContentPage({
    path: `/dashboard/gallery/${id}`,
    setStatus,
    remove: () => remove(id),
  });
  // Edit placement: its request form's edit dialog is open.
  const [editingRequest, setEditingRequest] = useState(false);

  if (error?.status === 404) {
    return (
      <>
        <p>Gallery not found.</p>
        <Link href="/dashboard">Back to dashboard</Link>
      </>
    );
  }
  if (error) return <p>{error.message}</p>;
  if (loading) return <p>Loading…</p>;

  return (
    <article>
      <section className={styles.postPage}>
        <p>Website: {gallery.websiteName}</p>
        <h1>Gallery Name: {gallery.galleryName}</h1>
        <ContentStatus
          status={gallery.status}
          publishAt={gallery.publishAt}
          pending={page.statusPending}
          onChange={page.changeStatus}
          onPublishAtSave={setPublishAt}
          publishDateNote={GALLERY_PUBLISH_DATE_NOTE}
        />

        <dl>
          {/* The slug, so the site owner can say which gallery goes where on their website. */}
          <dt className={styles.key}>Gallery Code:</dt>
          <dd>{gallery.slug}</dd>
          {/* Once its request form was sent: where the site owner asked for it to go. */}
          {gallery.requestedAt && (
            <>
              {/* Its placement beside it: requested until the admin sets it live. */}
              <dt className={styles.key}>
                Placement:{" "}
                {gallery.placement && (
                  <Pill
                    label={gallery.placement}
                    tone={placementTone(gallery.placement)}
                  />
                )}
              </dt>
              <dd style={{ whiteSpace: "pre-line" }}>
                {gallery.requestNote ?? "None"}
              </dd>
              {/* Just under the note it edits. */}
              <dd>
                <button
                  type="button"
                  disabled={page.deletePending}
                  onClick={() => setEditingRequest(true)}
                  className={`actionButton ${styles.editRequestButton}`}
                >
                  Edit placement
                </button>
              </dd>
            </>
          )}
          <dt className={styles.key}>Title:</dt>
          <dd>{gallery.title ?? "None"}</dd>
          <dt className={styles.key}>Copy:</dt>
          {/* pre-line keeps the line breaks the site owner typed. */}
          <dd style={{ whiteSpace: "pre-line" }}>{gallery.copy ?? "None"}</dd>
        </dl>

        <GalleryImageGrid heading="Images:" images={gallery.images} />

        <ContentTimestamps
          createdAt={gallery.createdAt}
          updatedAt={gallery.updatedAt}
        />

        <ContentActions
          noun="Gallery"
          deletePending={page.deletePending}
          onEdit={() => page.setEditing(true)}
          onDelete={() => page.setConfirmingDelete(true)}
          confirmingDelete={page.confirmingDelete}
          deleteMessage={deleteGalleryMessage(gallery.galleryName)}
          onConfirmDelete={page.deleteItem}
          onCancelDelete={() => page.setConfirmingDelete(false)}
          message={page.message}
          onMessageClose={() => page.setMessage(null)}
        />

        {page.editing && (
          <EditGalleryForm
            gallery={gallery}
            onSubmit={update}
            onClose={() => page.setEditing(false)}
          />
        )}
        {editingRequest && (
          // useGallery stores the returned Gallery, so the page shows the new note.
          <AbilityRequestDialog
            {...galleryRequestCopy(gallery.websiteName, gallery)}
            initialNote={gallery.requestNote}
            onSubmit={editRequest}
            onSent={() => setEditingRequest(false)}
            onCancel={() => setEditingRequest(false)}
          />
        )}
      </section>
    </article>
  );
}
