// Single staff profile view: one staff member's details, photo, links and portfolio, with Edit,
// Delete and its Published switch. A Client Component on purpose: per-user data is only fetched
// client-side.

"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useStaffProfile } from "../../../_hooks/useStaffProfile";
import { useStaffProfiles } from "../../../_hooks/useStaffProfiles";
import { useSiteOwnerData } from "../../../_hooks/useSiteOwnerData";
import { useContentPage } from "../../../_hooks/useContentPage";
import StaffProfileForm from "../../../_components/siteOwner/staffProfiles/StaffProfileForm";
import ContentStatus from "../../../_components/siteOwner/contentForm/ContentStatus";
import ContentTimestamps from "../../../_components/siteOwner/contentForm/ContentTimestamps";
import ContentActions from "../../../_components/siteOwner/contentForm/ContentActions";
import CropPreview from "../../../_components/siteOwner/contentForm/CropPreview";
import GalleryImageGrid from "../../../_components/siteOwner/contentForm/GalleryImageGrid";
import { findAbility } from "../../../_lib/abilities";
import { SLUG_READ_ONLY_NOTE } from "../../../_lib/postFields";
import { staffProfileToFormValues } from "../../../_lib/staffProfiles";
import {
  STAFF_PROFILE_PUBLISH_DATE_NOTE,
  deleteStaffProfileMessage,
  emailLinkText,
} from "../../../_lib/staffProfileFields";

import styles from "../../../_styling/postPage.module.css";
import profileStyles from "../../../_styling/staffProfile.module.css";

export default function StaffProfilePage() {
  const { id } = useParams();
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

  // ?edit=1's form waits for the websites too, since they give the frame.
  const page = useContentPage({
    path: `/dashboard/staffProfile/${id}`,
    setStatus,
    remove: () => remove(id),
  });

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

  return (
    <article>
      <section className={styles.postPage}>
        <p>Website: {profile.websiteName}</p>
        <h1>Name: {profile.name}</h1>
        <ContentStatus
          status={profile.status}
          publishAt={profile.publishAt}
          pending={page.statusPending}
          onChange={page.changeStatus}
          onPublishAtSave={setPublishAt}
          publishDateNote={STAFF_PROFILE_PUBLISH_DATE_NOTE}
        />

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
              ? `${profile.email} (${emailLinkText(profile.emailText)})`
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

        <ContentTimestamps
          createdAt={profile.createdAt}
          updatedAt={profile.updatedAt}
        />

        <ContentActions
          noun="Staff Profile"
          editDisabled={!frame}
          deletePending={page.deletePending}
          onEdit={() => page.setEditing(true)}
          onDelete={() => page.setConfirmingDelete(true)}
          confirmingDelete={page.confirmingDelete}
          deleteMessage={deleteStaffProfileMessage(profile.name, isLast)}
          onConfirmDelete={page.deleteItem}
          onCancelDelete={() => page.setConfirmingDelete(false)}
          message={page.message}
          onMessageClose={() => page.setMessage(null)}
        />

        {page.editing && frame && (
          <StaffProfileForm
            mode="edit"
            websiteId={profile.websiteId}
            frame={frame}
            initialValues={staffProfileToFormValues(profile)}
            onSubmit={update}
            // No success dialog: useStaffProfile already holds the API's updated copy.
            onSuccess={() => page.setEditing(false)}
            onClose={() => page.setEditing(false)}
          />
        )}
      </section>
    </article>
  );
}
