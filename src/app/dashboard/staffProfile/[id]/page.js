// Single staff profile view: one staff member's details, photo, links and portfolio, with Edit,
// Delete and its Published switch. A Client Component on purpose: per-user data is only fetched
// client-side.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useStaffProfile } from "../../../_hooks/useStaffProfile";
import { useStaffProfiles } from "../../../_hooks/useStaffProfiles";
import { useSiteOwnerData } from "../../../_hooks/useSiteOwnerData";
import StaffProfileForm from "../../../_components/siteOwner/staffProfiles/StaffProfileForm";
import MessageDialog from "../../../_components/dialogs/MessageDialog";
import ConfirmDialog from "../../../_components/dialogs/ConfirmDialog";
import Toggle from "../../../_components/controls/Toggle";
import Pill from "../../../_components/controls/Pill";
import PublishDateEditor from "../../../_components/siteOwner/contentForm/PublishDateEditor";
import CropPreview from "../../../_components/siteOwner/contentForm/CropPreview";
import GalleryImageGrid from "../../../_components/siteOwner/contentForm/GalleryImageGrid";
import { findAbility } from "../../../_lib/abilities";
import { SLUG_READ_ONLY_NOTE } from "../../../_lib/postFields";
import { staffProfileToFormValues } from "../../../_lib/staffProfiles";
import {
  EMAIL_TEXT_DEFAULT,
  STAFF_PROFILE_PUBLISH_DATE_NOTE,
  deleteStaffProfileMessage,
} from "../../../_lib/staffProfileFields";
import { statusTone } from "../../../_lib/pillTones";

import styles from "../../../_styling/postPage.module.css";
import profileStyles from "../../../_styling/staffProfile.module.css";

export default function StaffProfilePage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    data: profile,
    loading,
    error,
    update,
    setStatus,
    setPublishAt,
  } = useStaffProfile(id);
  const { remove } = useStaffProfiles();
  // The dashboard layout's websites: the frame the photo is cropped to, and whether this is the
  // website's last staff member.
  const websites = useSiteOwnerData();

  // ?edit=1 (the ⋮ menu's Edit) opens the form; it shows once the profile and websites have loaded.
  const openEditOnLoad = searchParams.get("edit") === "1";
  const [editing, setEditing] = useState(openEditOnLoad);
  const [statusPending, setStatusPending] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deletePending, setDeletePending] = useState(false);
  // The open error dialog's text: a failed status change or delete.
  const [message, setMessage] = useState(null);

  // Drops ?edit=1 from the address once read, so a refresh or Back doesn't reopen the form.
  useEffect(() => {
    if (openEditOnLoad) router.replace(`/dashboard/staffProfile/${id}`);
  }, [openEditOnLoad, router, id]);

  if (error?.status === 404) {
    return (
      <>
        <p>Staff profile not found.</p>
        <Link href="/dashboard">Back to dashboard</Link>
      </>
    );
  }
  if (error) return <p>{error.message}</p>;
  if (loading) return <p>Loading…</p>;

  const website = websites.data?.find((item) => item.id === profile.websiteId);
  const frame = website && findAbility(website, "staffProfiles")?.frame;
  const isLast = website?.staffProfiles.length === 1;

  // useStaffProfile stores the API's profile on success, which moves the pill and the switch
  // together.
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

  // The confirm dialog closes first; Delete reads "Deleting…" while the request is in flight.
  async function deleteProfile() {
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
        <p>Website: {profile.websiteName}</p>
        <h1>Name: {profile.name}</h1>
        <div className={styles.statusRow}>
          <Pill
            label={profile.status}
            tone={statusTone(profile.status)}
            className={styles.statusPill}
          />
          <Toggle
            label="Published"
            statusColors
            offLabel="draft"
            onLabel="published"
            checked={profile.status === "published"}
            disabled={statusPending}
            onChange={changeStatus}
          />
        </div>
        {/* Keyed on the saved date, so a save (or the switch clearing it) starts the field afresh. */}
        {profile.status === "draft" && (
          <PublishDateEditor
            key={profile.publishAt ?? "none"}
            publishAt={profile.publishAt}
            onSave={setPublishAt}
            note={STAFF_PROFILE_PUBLISH_DATE_NOTE}
          />
        )}

        <dl>
          <dt className={styles.key}>
            Web address:{" "}
            <i className={styles.slugNote}>*{SLUG_READ_ONLY_NOTE}</i>
          </dt>
          <dd>{profile.slug}</dd>
          <dt className={styles.key}>Photo:</dt>
          <dd>
            {profile.photo ? (
              <div className={profileStyles.previewPhoto}>
                <CropPreview
                  src={profile.photo.src}
                  width={profile.photo.width}
                  height={profile.photo.height}
                  crop={profile.photo.crop}
                  alt={profile.photo.altText}
                />
              </div>
            ) : (
              "None"
            )}
          </dd>
          <dt className={styles.key}>Bio:</dt>
          {/* pre-line keeps the line breaks the site owner typed. */}
          <dd style={{ whiteSpace: "pre-line" }}>{profile.bio ?? "None"}</dd>
          <dt className={styles.key}>Email:</dt>
          {/* With the words its link shows on the website. */}
          <dd>
            {profile.email
              ? `${profile.email} (${profile.emailText ?? EMAIL_TEXT_DEFAULT})`
              : "None"}
          </dd>
          <dt className={styles.key}>Links:</dt>
          <dd>
            {profile.links.length === 0 ? (
              "None"
            ) : (
              <ul className={profileStyles.links}>
                {profile.links.map((link) => (
                  <li key={`${link.text} ${link.url}`}>
                    <a href={link.url} target="_blank" rel="noreferrer">
                      {link.text}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </dd>
        </dl>

        {profile.portfolio.length > 0 ? (
          <GalleryImageGrid heading="Portfolio:" images={profile.portfolio} />
        ) : (
          <p>
            <span className={styles.key}>Portfolio:</span> None
          </p>
        )}

        <div className={styles.timeStampSection}>
          <p>
            <span className={styles.key}>Created:</span>{" "}
            {new Date(profile.createdAt).toLocaleString()}
          </p>
          <p>
            <span className={styles.key}>Last updated:</span>{" "}
            {new Date(profile.updatedAt).toLocaleString()}
          </p>
        </div>

        <div className={styles.actionRow}>
          <button
            type="button"
            disabled={deletePending || !frame}
            onClick={() => setEditing(true)}
          >
            Edit Staff Profile
          </button>
          <button
            type="button"
            disabled={deletePending}
            onClick={() => setConfirmingDelete(true)}
          >
            {deletePending ? "Deleting…" : "Delete Staff Profile"}
          </button>
        </div>

        {editing && frame && (
          <StaffProfileForm
            mode="edit"
            websiteId={profile.websiteId}
            frame={frame}
            initialValues={staffProfileToFormValues(profile)}
            onSubmit={update}
            // No success dialog: useStaffProfile already holds the API's updated copy.
            onSuccess={() => setEditing(false)}
            onClose={() => setEditing(false)}
          />
        )}
        {confirmingDelete && (
          <ConfirmDialog
            message={deleteStaffProfileMessage(profile.name, isLast)}
            confirmLabel="Delete Staff Profile"
            onConfirm={deleteProfile}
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
