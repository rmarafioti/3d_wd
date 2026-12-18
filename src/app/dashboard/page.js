// Site owner dashboard: the websites' tables, the Create forms, the rows' ⋮ saves, the staff's order
// and the request dialog (the Abilities aside is the layout's). Client-side, so no user data is server-rendered.

"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSiteOwnerData } from "../_hooks/useSiteOwnerData";
import { usePosts } from "../_hooks/usePosts";
import { useGalleries } from "../_hooks/useGalleries";
import { useAbilities } from "../_hooks/useAbilities";
import { useStaffProfiles } from "../_hooks/useStaffProfiles";
import {
  abilityRequestCopy,
  findAbility,
  galleryRequestCopy,
  pendingRequest,
} from "../_lib/abilities";
import { deletePostMessage } from "../_lib/postFields";
import { deleteGalleryMessage } from "../_lib/galleryFields";
import { deleteStaffProfileMessage } from "../_lib/staffProfileFields";
import { moveItem } from "../_lib/lists";
import PostForm from "../_components/siteOwner/posts/PostForm";
import GalleryForm from "../_components/siteOwner/galleries/GalleryForm";
import StaffBuilder from "../_components/siteOwner/staffProfiles/StaffBuilder";
import StaffProfileForm from "../_components/siteOwner/staffProfiles/StaffProfileForm";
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
  // The form open on top of the page: "post", "gallery", "staffProfiles" or null.
  const [creating, setCreating] = useState(null);
  // The website a staff member is being added to ("Add a staff member"), or null.
  const [addingMemberTo, setAddingMemberTo] = useState(null);
  // What is being deleted, from its row's ⋮ menu, or null: { post }, { gallery } or
  // { staffProfile, isLast }.
  const [deleting, setDeleting] = useState(null);
  // Whether a staff order is being saved and refetched, so a second move waits for the order it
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
    if (["post", "gallery", "staffProfiles"].includes(createParam)) {
      setCreating(createParam);
    }
  }

  // Only websites with the Photo Galleries ability can have galleries, so only they are offered to
  // Create a Gallery.
  const galleryWebsites = websites.data?.filter((website) =>
    findAbility(website, "galleries"),
  );
  // A form shows once what it needs has loaded: the websites for a post, and a website with Photo
  // Galleries for a gallery (a ?create=gallery without one opens nothing).
  const postFormOpen = creating === "post" && Boolean(websites.data);
  const galleryFormOpen = creating === "gallery" && galleryWebsites?.length > 0;
  // Once loaded with none, the gallery form is let go, so adding Photo Galleries later doesn't
  // suddenly open it.
  if (creating === "gallery" && galleryWebsites?.length === 0) {
    setCreating(null);
  }
  // Create Staff Profiles builds a website's staff once: only websites with Staff Profiles and no
  // staff yet are offered, and with none it opens nothing.
  const unstaffedWebsites = websites.data?.filter(
    (website) =>
      findAbility(website, "staffProfiles") &&
      website.staffProfiles.length === 0,
  );
  const staffBuilderOpen =
    creating === "staffProfiles" && unstaffedWebsites?.length > 0;
  if (creating === "staffProfiles" && unstaffedWebsites?.length === 0) {
    setCreating(null);
  }

  // Waits while a Create form is open: its save's refetch is what makes it pending.
  const formOpen =
    postFormOpen || galleryFormOpen || staffBuilderOpen || addingMemberTo;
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
    websites.refetch();
  }

  // A request form's heading, message and request: a gallery's names the gallery, which has its own
  // place on the website; the posts' and the staff profiles' are the ability's.
  function requestCopy({ website, ability, gallery }) {
    if (gallery) {
      return {
        ...galleryRequestCopy(website.websiteName, gallery),
        onSubmit: (requestNote) => galleries.request(gallery.id, requestNote),
      };
    }
    return {
      ...abilityRequestCopy(website, ability.kind),
      onSubmit: (requestNote) => abilities.request(ability.id, requestNote),
    };
  }

  // No confirmation: a status change is undone the same way. The row's pill changes once the list
  // has refetched. setStatus is usePosts', useGalleries' or useStaffProfiles'.
  async function changeStatus(setStatus, item, status) {
    try {
      await setStatus(item.id, status);
      websites.refetch();
    } catch (err) {
      setActionError(err.message);
    }
  }

  // The confirm dialog closes first. On success the list refetches, keeping its rows meanwhile,
  // so the post, gallery or staff profile simply leaves its table.
  async function confirmDelete() {
    const { post, gallery, staffProfile } = deleting;
    setDeleting(null);
    try {
      if (post) await posts.remove(post.id);
      else if (gallery) await galleries.remove(gallery.id);
      else await staffProfiles.remove(staffProfile.id);
      websites.refetch();
    } catch (err) {
      setActionError(err.message);
    }
  }

  // Moves one member of a website's staff and saves the whole new order, then the list refetches.
  async function moveStaffProfile(website, profile, offset) {
    if (moving) return;
    const ids = website.staffProfiles.map((item) => item.id);
    setMoving(true);
    try {
      await staffProfiles.setOrder(
        website.id,
        moveItem(ids, ids.indexOf(profile.id), offset),
      );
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
          onDeletePost={(post) => setDeleting({ post })}
          onGalleryStatusChange={(gallery, status) =>
            changeStatus(galleries.setStatus, gallery, status)
          }
          onDeleteGallery={(gallery) => setDeleting({ gallery })}
          onAddStaffMember={setAddingMemberTo}
          onStaffProfileStatusChange={(profile, status) =>
            changeStatus(staffProfiles.setStatus, profile, status)
          }
          onDeleteStaffProfile={(website, staffProfile) =>
            setDeleting({
              staffProfile,
              isLast: website.staffProfiles.length === 1,
            })
          }
          onMoveStaffProfile={moveStaffProfile}
        />

        {postFormOpen && (
          <PostForm
            mode="create"
            websites={websites.data}
            onSubmit={posts.create}
            onSuccess={handleCreated}
            onClose={() => setCreating(null)}
          />
        )}
        {galleryFormOpen && (
          <GalleryForm
            mode="create"
            websites={galleryWebsites}
            onSubmit={galleries.create}
            onSuccess={handleCreated}
            onClose={() => setCreating(null)}
          />
        )}
        {staffBuilderOpen && (
          <StaffBuilder
            websites={unstaffedWebsites}
            onSubmit={staffProfiles.createStaff}
            onSuccess={handleCreated}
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
        {deleting?.post && (
          <ConfirmDialog
            message={deletePostMessage(deleting.post.postName)}
            confirmLabel="Delete Post"
            onConfirm={confirmDelete}
            onClose={() => setDeleting(null)}
          />
        )}
        {deleting?.gallery && (
          <ConfirmDialog
            message={deleteGalleryMessage(deleting.gallery.galleryName)}
            confirmLabel="Delete Gallery"
            onConfirm={confirmDelete}
            onClose={() => setDeleting(null)}
          />
        )}
        {deleting?.staffProfile && (
          <ConfirmDialog
            message={deleteStaffProfileMessage(
              deleting.staffProfile.name,
              deleting.isLast,
            )}
            confirmLabel="Delete Staff Profile"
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
