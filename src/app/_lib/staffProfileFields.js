// staffProfileFields: a staff profile's own fields (label, name in sentences, limit, help text,
// empty row), shared by its form, toolbar and page so each reads the same, and its limits.

// The words an email link shows when its link text is blank (docs/api.md → Notes, emailText).
export const EMAIL_TEXT_DEFAULT = "Contact me";

// The words an email link shows: its own text, trimmed, or EMAIL_TEXT_DEFAULT when blank.
export function emailLinkText(emailText) {
  return (emailText ?? "").trim() || EMAIL_TEXT_DEFAULT;
}

// The limits match docs/api.md → Validation rules, written only here: validation.js reads them.
export const STAFF_PROFILE_FIELDS = {
  name: {
    label: "Name",
    name: "name",
    max: 100,
  },
  bio: {
    label: "Bio",
    name: "bio",
    max: 2000,
    multiline: true,
    note: "Line breaks you add will show on your website.",
    empty: "No bio",
  },
  email: {
    label: "Email",
    name: "email",
    type: "email",
    note: "Shown on your website as a link with the words above.",
    empty: "No email",
  },
  // The email link's own words, edited with the email; blank shows the default.
  emailText: {
    label: "Email text",
    name: "email text",
    max: 100,
    placeholder: EMAIL_TEXT_DEFAULT,
    note: `The words your website links to this email. Left blank, it shows "${EMAIL_TEXT_DEFAULT}".`,
  },
};

// The fields one toolbar row edits in one dialog, in their order there: the email's link text,
// then the email.
export const FIELDS_BY_ROW = {
  bio: ["bio"],
  email: ["emailText", "email"],
};

// The optional text fields, in the order they show on the profile.
export const OPTIONAL_STAFF_PROFILE_FIELDS = ["bio", "email"];

export const MAX_LINK_TEXT = 100;
export const MAX_LINKS = 4;
export const MAX_PORTFOLIO_IMAGES = 20;
// A website's staff, and how many members Create Staff Profiles saves at once.
export const MAX_STAFF_PROFILES = 15;
export const MAX_STAFF_BATCH = 5;

// The publish date's note, the same in the forms and on the profile page.
export const STAFF_PROFILE_PUBLISH_DATE_NOTE =
  "Your staff profiles also need their placement before they show on your website.";

// Delete's confirmation, the same on the profile page and the dashboard's ⋮ menu. Deleting the
// last member deletes the staff, so that one says so.
export function deleteStaffProfileMessage(name, isLast) {
  if (isLast)
    return `Delete ${name}? ${name} is your last staff member, so your staff will be deleted. You can restore it from Recently Deleted for 30 days, or start again with Create Staff Profiles.`;
  return `Delete ${name}? It will be removed from your dashboard and your website. You can restore it from Recently Deleted for 30 days.`;
}
