// WebsiteList (site owner): each website on /dashboard with its posts' placement and post table and,
// once it has them, its gallery table, its staff and its FAQs. The dashboard owns every request and
// confirmation.

import Pill from "../../controls/Pill";
import PostTable from "./PostTable";
import GalleryTable from "./GalleryTable";
import StaffProfileTable from "./StaffProfileTable";
import FaqTable from "./FaqTable";
import { findAbility, placementTone } from "../../../_lib/abilities";
import { MAX_STAFF_PROFILES } from "../../../_lib/staffProfileFields";
import { FAQS_FULL_MESSAGE, MAX_FAQS } from "../../../_lib/faqFields";

import styles from "../../../_styling/postTable.module.css";

// A placement pill under its heading (posts, staff profiles, FAQs), shown once the request form was
// sent, so a live placement with nothing in it yet reads as intended.
function PlacementRow({ placement }) {
  return (
    <p className={styles.placementRow}>
      <span className={styles.placementLabel}>Placement:</span>
      <Pill label={placement} tone={placementTone(placement)} />
    </p>
  );
}

// A section the site owner orders (the staff, the FAQs): its placement at the left and, given onAdd,
// its add button at the right, on one line over its table (children). fullText: why nothing more can
// be added, once the website holds the most it can, which disables the button.
function OrderedSection({
  heading,
  placement,
  addLabel,
  onAdd,
  fullText,
  children,
}) {
  return (
    <>
      <h3 className={styles.tableHeader}>{heading}</h3>
      <div className={styles.tableActions}>
        {placement && <PlacementRow placement={placement} />}
        {onAdd && (
          <button
            type="button"
            disabled={Boolean(fullText)}
            onClick={onAdd}
            className={`actionButton ${styles.addButton}`}
          >
            {addLabel}
          </button>
        )}
      </div>
      {fullText && <p>{fullText}</p>}
      {children}
    </>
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
  onAddFaq,
  onFaqStatusChange,
  onDeleteFaq,
  onMoveFaq,
}) {
  if (error) return <p>{error.message}</p>;
  if (loading && !websites) return <p>Loading…</p>;
  if (websites.length === 0) return <p>You have no websites yet.</p>;

  return websites.map((website) => {
    const postsPlacement = findAbility(website, "posts")?.placement;
    const staffAbility = findAbility(website, "staffProfiles");
    const faqAbility = findAbility(website, "faqs");
    const { staffProfiles, faqs } = website;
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
          <OrderedSection
            heading="Staff Profiles"
            placement={staffAbility.placement}
            addLabel="Add a staff member"
            // Once the staff exists: Create Staff Profiles builds it, then members join one at a
            // time.
            onAdd={
              staffProfiles.length > 0
                ? () => onAddStaffMember(website)
                : undefined
            }
            fullText={
              staffProfiles.length >= MAX_STAFF_PROFILES &&
              `Maximum of ${MAX_STAFF_PROFILES} staff profiles`
            }
          >
            <StaffProfileTable
              staffProfiles={staffProfiles}
              onStatusChange={onStaffProfileStatusChange}
              onDelete={(profile) => onDeleteStaffProfile(website, profile)}
              onMove={(profile, offset) =>
                onMoveStaffProfile(website, profile, offset)
              }
            />
          </OrderedSection>
        )}
        {faqAbility && (
          <OrderedSection
            heading="FAQs"
            placement={faqAbility.placement}
            addLabel="Add an FAQ"
            // As for the staff: Create FAQs builds the section first.
            onAdd={faqs.length > 0 ? () => onAddFaq(website) : undefined}
            fullText={faqs.length >= MAX_FAQS && FAQS_FULL_MESSAGE}
          >
            <FaqTable
              faqs={faqs}
              onStatusChange={onFaqStatusChange}
              onDelete={(faq) => onDeleteFaq(website, faq)}
              onMove={(faq, offset) => onMoveFaq(website, faq, offset)}
            />
          </OrderedSection>
        )}
      </section>
    );
  });
}
