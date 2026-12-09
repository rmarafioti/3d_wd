// WebsiteList (site owner): each website on /dashboard with its posts' placement and post table and,
// once it has them, its gallery table and its staff. The dashboard owns every request and
// confirmation.

import Pill from "../../controls/Pill";
import PostTable from "./PostTable";
import GalleryTable from "./GalleryTable";
import StaffProfileTable from "./StaffProfileTable";
import { findAbility, placementTone } from "../../../_lib/abilities";
import { MAX_STAFF_PROFILES } from "../../../_lib/staffProfileFields";

import styles from "../../../_styling/postTable.module.css";

// A placement pill under its heading (posts, staff profiles), shown once the request form was
// sent, so a live placement with nothing in it yet reads as intended.
function PlacementRow({ placement }) {
  return (
    <p className={styles.placementRow}>
      <span className={styles.placementLabel}>Placement:</span>
      <Pill label={placement} tone={placementTone(placement)} />
    </p>
  );
}

export default function WebsiteList({
  websites,
  loading,
  error,
  onPostStatusChange,
  onDeletePost,
  onGalleryStatusChange,
  onDeleteGallery,
  onAddStaffMember,
  onStaffProfileStatusChange,
  onDeleteStaffProfile,
  onMoveStaffProfile,
}) {
  if (error) return <p>{error.message}</p>;
  if (loading && !websites) return <p>Loading…</p>;
  if (websites.length === 0) return <p>You have no websites yet.</p>;

  return websites.map((website) => {
    const postsPlacement = findAbility(website, "posts")?.placement;
    const staffAbility = findAbility(website, "staffProfiles");
    const { staffProfiles = [] } = website;
    const staffFull = staffProfiles.length >= MAX_STAFF_PROFILES;
    return (
      <section key={website.id} className={styles.postList}>
        <h2 className={styles.websiteHeader}>Website: {website.websiteName}</h2>
        <h3 className={styles.tableHeader}>Posts</h3>
        {postsPlacement && <PlacementRow placement={postsPlacement} />}
        <PostTable
          posts={website.posts}
          onStatusChange={onPostStatusChange}
          onDelete={onDeletePost}
        />
        {findAbility(website, "galleries") && (
          <>
            <h3 className={styles.tableHeader}>Galleries</h3>
            <GalleryTable
              galleries={website.galleries}
              onStatusChange={onGalleryStatusChange}
              onDelete={onDeleteGallery}
            />
          </>
        )}
        {staffAbility && (
          <>
            <h3 className={styles.tableHeader}>Staff Profiles</h3>
            {/* The placement at the left and, once the staff exists (Create Staff Profiles builds
                it, then members join one at a time), Add a staff member at the right, on one
                line. */}
            <div className={styles.staffActions}>
              {staffAbility.placement && (
                <PlacementRow placement={staffAbility.placement} />
              )}
              {staffProfiles.length > 0 && (
                <button
                  type="button"
                  disabled={staffFull}
                  onClick={() => onAddStaffMember(website)}
                  className={`actionButton ${styles.addButton}`}
                >
                  Add a staff member
                </button>
              )}
            </div>
            {staffFull && <p>Maximum of {MAX_STAFF_PROFILES} staff profiles</p>}
            <StaffProfileTable
              staffProfiles={staffProfiles}
              onStatusChange={onStaffProfileStatusChange}
              onDelete={(profile) => onDeleteStaffProfile(website, profile)}
              onMove={(profile, offset) =>
                onMoveStaffProfile(website, profile, offset)
              }
            />
          </>
        )}
      </section>
    );
  });
}
