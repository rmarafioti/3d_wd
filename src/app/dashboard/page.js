// Site owner dashboard: the websites' tables, the Create forms, the rows' ⋮ saves, the staff's and
// FAQs' order and the request dialog (the Abilities aside is the layout's). Client-side on purpose.

"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSiteOwnerData } from "../_hooks/useSiteOwnerData";
import { usePosts } from "../_hooks/usePosts";
import { useGalleries } from "../_hooks/useGalleries";
import { useAbilities } from "../_hooks/useAbilities";
import { useStaffProfiles } from "../_hooks/useStaffProfiles";
import { useFaqs } from "../_hooks/useFaqs";
import {
  abilityRequestCopy,
  findAbility,
  galleryRequestCopy,
  pendingRequest,
} from "../_lib/abilities";
import { deletePostMessage } from "../_lib/postFields";
import { deleteGalleryMessage } from "../_lib/galleryFields";
import { deleteStaffProfileMessage } from "../_lib/staffProfileFields";
import { deleteFaqMessage } from "../_lib/faqFields";
import { isCreateForm, websitesFor } from "../_lib/createLinks";
import { moveItem } from "../_lib/lists";
import PostForm from "../_components/siteOwner/posts/PostForm";
import GalleryForm from "../_components/siteOwner/galleries/GalleryForm";
import StaffBuilder from "../_components/siteOwner/staffProfiles/StaffBuilder";
import StaffProfileForm from "../_components/siteOwner/staffProfiles/StaffProfileForm";
import FaqBuilder from "../_components/siteOwner/faqs/FaqBuilder";
import FaqForm from "../_components/siteOwner/faqs/FaqForm";
import WebsiteList from "../_components/siteOwner/dashboard/WebsiteList";
import MessageDialog from "../_components/dialogs/MessageDialog";
import ConfirmDialog from "../_components/dialogs/ConfirmDialog";
import AbilityRequestDialog from "../_components/siteOwner/abilities/AbilityRequestDialog";

import styles from "../_styling/dashPages.module.css";

export default function DashboardPage() {
  const websites = useSiteOwnerData();
  const router = useRouter();
  const searchParams = useSearchParams();
  const posts = usePosts();
  const galleries = useGalleries();
  const abilities = useAbilities();
  const staffProfiles = useStaffProfiles();
  const faqs = useFaqs();
  // The form open on top of the page: its ?create= value, or null.
  const [creating, setCreating] = useState(null);
  // The website a staff member is being added to ("Add a staff member"), or null.
  const [addingMemberTo, setAddingMemberTo] = useState(null);
  // The website an FAQ is being added to ("Add an FAQ"), or null.
  const [addingFaqTo, setAddingFaqTo] = useState(null);
  // A new section's message saying where it goes that couldn't be sent, or null: { abilityId,
  // requestNote, error }. The section was saved, so its request dialog opens on it.
  const [unsentRequest, setUnsentRequest] = useState(null);
  // What is being deleted, from its row's ⋮ menu, or null: { message, confirmLabel, remove }, its
  // confirmation and its request.
  const [deleting, setDeleting] = useState(null);
  // Whether a new order is being saved and refetched, so a second move waits for the order it
  // moves in. It clears once the refetched websites arrive (adjusting state while rendering).
  const [moving, setMoving] = useState(false);
  const [movedData, setMovedData] = useState(null);
  // A failed status change's or delete's message, held only while its dialog is open.
  const [actionError, setActionError] = useState(null);
  // The ?create= value last read, so a Navbar link opens its form whenever it is followed, even
  // with the dashboard already open (adjusting state while rendering, not in an effect).
  const [readCreate, setReadCreate] = useState(null);

  if (moving && movedData && websites.data !== movedData) {
    setMoving(false);
    setMovedData(null);
  }
  const createParam = searchParams.get("create");
  if (createParam !== readCreate) {
    setReadCreate(createParam);
    if (isCreateForm(createParam)) setCreating(createParam);
  }

  // The websites the Create form offers, once they have loaded. A form shows once it has one to
  // offer (Create a Post opens even with none). With none, the form is let go, so adding its
  // ability later doesn't suddenly open it.
  const offered =
    creating && websites.data ? websitesFor(websites.data, creating) : null;
  const canOpen = creating === "post" || offered?.length > 0;
  if (offered && !canOpen) setCreating(null);
  const openForm = offered && canOpen ? creating : null;

  // Waits while a Create form is open: its save's refetch is what makes it pending.
  const formOpen = openForm || addingMemberTo || addingFaqTo;
  const pending = formOpen ? null : pendingRequest(websites.data);

  // Drops ?create= from the address once read, so a refresh or Back doesn't reopen the form.
  useEffect(() => {
    if (createParam) router.replace("/dashboard");
  }, [createParam, router]);

  // No success dialog: the new row appearing in its table shows it was created. The list keeps its
  // rows while it refetches.
  function handleCreated() {
    setCreating(null);
    setAddingMemberTo(null);
    setAddingFaqTo(null);
    websites.refetch();
  }

  function handleSectionCreated(unsent) {
    setUnsentRequest(unsent ?? null);
    handleCreated();
  }

  // A request form's heading, message and request: a gallery's names the gallery, which has its own
  // place on the website; the others' are the ability's.
  function requestCopy({ website, ability, gallery }) {
    if (gallery) {
      return {
        ...galleryRequestCopy(website.websiteName, gallery),
        onSubmit: (requestNote) => galleries.request(gallery.id, requestNote),
      };
    }
    const unsent =
      unsentRequest?.abilityId === ability.id ? unsentRequest : null;
    return {
      ...abilityRequestCopy(website, ability.kind),
      initialNote: unsent?.requestNote,
      initialError: unsent?.error,
      onSubmit: (requestNote) => abilities.request(ability.id, requestNote),
    };
  }

  // No confirmation: a status change is undone the same way. The row's pill changes once the list
  // has refetched. setStatus is the item's own hook's.
  async function changeStatus(setStatus, item, status) {
    try {
      await setStatus(item.id, status);
      websites.refetch();
    } catch (err) {
      setActionError(err.message);
    }
  }

  // The confirm dialog closes first. On success the list refetches, keeping its rows meanwhile,
  // so the item simply leaves its table.
  async function confirmDelete() {
    const { remove } = deleting;
    setDeleting(null);
    try {
      await remove();
      websites.refetch();
    } catch (err) {
      setActionError(err.message);
    }
  }

  // Moves one item of a list the site owner orders and saves the whole new order, then the list
  // refetches. items: the website's whole list.
  async function moveWithin(items, item, offset, { setOrder, websiteId }) {
    if (moving) return;
    const ids = items.map(({ id }) => id);
    setMoving(true);
    try {
      await setOrder(websiteId, moveItem(ids, ids.indexOf(item.id), offset));
      setMovedData(websites.data);
      websites.refetch();
    } catch (err) {
      setMoving(false);
      setActionError(err.message);
    }
  }

  return (
    <article>
      <section className={styles.siteOwnerAccount}>
        <WebsiteList
          websites={websites.data}
          loading={websites.loading}
          error={websites.error}
          onPostStatusChange={(post, status) =>
            changeStatus(posts.setStatus, post, status)
          }
          onDeletePost={(post) =>
            setDeleting({
              message: deletePostMessage(post.postName),
              confirmLabel: "Delete Post",
              remove: () => posts.remove(post.id),
            })
          }
          onGalleryStatusChange={(gallery, status) =>
            changeStatus(galleries.setStatus, gallery, status)
          }
          onDeleteGallery={(gallery) =>
            setDeleting({
              message: deleteGalleryMessage(gallery.galleryName),
              confirmLabel: "Delete Gallery",
              remove: () => galleries.remove(gallery.id),
            })
          }
          onAddStaffMember={setAddingMemberTo}
          onStaffProfileStatusChange={(profile, status) =>
            changeStatus(staffProfiles.setStatus, profile, status)
          }
          onDeleteStaffProfile={(website, profile) =>
            setDeleting({
              message: deleteStaffProfileMessage(
                profile.name,
                website.staffProfiles.length === 1,
              ),
              confirmLabel: "Delete Staff Profile",
              remove: () => staffProfiles.remove(profile.id),
            })
          }
          onMoveStaffProfile={(website, profile, offset) =>
            moveWithin(website.staffProfiles, profile, offset, {
              setOrder: staffProfiles.setOrder,
              websiteId: website.id,
            })
          }
          onAddFaq={setAddingFaqTo}
          onFaqStatusChange={(faq, status) =>
            changeStatus(faqs.setStatus, faq, status)
          }
          onDeleteFaq={(website, faq) =>
            setDeleting({
              message: deleteFaqMessage(
                faq.question,
                website.faqs.length === 1,
              ),
              confirmLabel: "Delete FAQ",
              remove: () => faqs.remove(faq.id),
            })
          }
          onMoveFaq={(website, faq, offset) =>
            moveWithin(website.faqs, faq, offset, {
              setOrder: faqs.setOrder,
              websiteId: website.id,
            })
          }
        />

        {openForm === "post" && (
          <PostForm
            mode="create"
            websites={offered}
            onSubmit={posts.create}
            onSuccess={handleCreated}
            onClose={() => setCreating(null)}
          />
        )}
        {openForm === "gallery" && (
          <GalleryForm
            mode="create"
            websites={offered}
            onSubmit={galleries.create}
            onSuccess={handleCreated}
            onClose={() => setCreating(null)}
          />
        )}
        {openForm === "staffProfiles" && (
          <StaffBuilder
            websites={offered}
            onSubmit={staffProfiles.createMany}
            onRequest={abilities.request}
            onSuccess={handleSectionCreated}
            onClose={() => setCreating(null)}
          />
        )}
        {addingMemberTo && (
          <StaffProfileForm
            mode="create"
            websiteId={addingMemberTo.id}
            frame={findAbility(addingMemberTo, "staffProfiles").frame}
            onSubmit={staffProfiles.create}
            onSuccess={handleCreated}
            onClose={() => setAddingMemberTo(null)}
          />
        )}
        {openForm === "faqs" && (
          <FaqBuilder
            websites={offered}
            onSubmit={faqs.createMany}
            onRequest={abilities.request}
            onSuccess={handleSectionCreated}
            onClose={() => setCreating(null)}
          />
        )}
        {addingFaqTo && (
          <FaqForm
            mode="create"
            websiteId={addingFaqTo.id}
            onSubmit={faqs.create}
            onSuccess={handleCreated}
            onClose={() => setAddingFaqTo(null)}
          />
        )}
        {deleting && (
          <ConfirmDialog
            message={deleting.message}
            confirmLabel={deleting.confirmLabel}
            onConfirm={confirmDelete}
            onClose={() => setDeleting(null)}
          />
        )}
        {actionError && (
          <MessageDialog
            message={actionError}
            onClose={() => setActionError(null)}
          />
        )}
        {pending && (
          // Keyed, so the next pending form starts fresh and empty.
          <AbilityRequestDialog
            key={(pending.gallery ?? pending.ability).id}
            {...requestCopy(pending)}
            onSent={websites.refetch}
          />
        )}
      </section>
    </article>
  );
}
