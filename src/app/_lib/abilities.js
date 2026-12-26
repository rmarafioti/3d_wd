// abilities: the catalog of ability kinds and their labels, and the helpers that read a website's
// abilities: pill words and tones, the pending request form and the request dialog's copy.

// The API lists only the abilities a website has, so the frontend keeps every kind, and a kind the
// website doesn't have can offer "+ Add". Each kind is also the name of its list on a website
// (website.posts). noun: what its items are called in a sentence. placedOnce: all of its items go
// in one place on the website, so the request form and the placement are the ability's; without it,
// each item (a gallery) has its own. info is what the Abilities aside's "i" says it does.
export const ABILITY_KINDS = [
  {
    kind: "posts",
    label: "Posts",
    noun: "posts",
    placedOnce: true,
    removable: false,
    info: "Write posts with text and photos, add bold, italics, links and bulleted lists, and preview each post before it goes up. Publish it to your website or keep it as a draft. Tell us once where your posts should go, and we'll reply promptly by email with a mockup to approve.",
  },
  {
    kind: "galleries",
    label: "Photo Galleries",
    noun: "galleries",
    placedOnce: false,
    removable: true,
    info: "Create photo galleries of up to 30 photos each, with an optional square thumbnail and mobile crop for every photo. Give each gallery a title and copy, then tell us where on your website it should go. We'll reply promptly by email with a mockup to approve.",
  },
  {
    kind: "staffProfiles",
    label: "Staff Profiles",
    noun: "staff profiles",
    placedOnce: true,
    removable: true,
    info: "Add a profile for each member of your staff, with a photo, bio, contact email, links and a portfolio of up to 20 photos, in the order you choose. Tell us once where your staff should go, and we'll reply promptly by email with a mockup to approve.",
  },
  {
    kind: "faqs",
    label: "FAQs",
    noun: "FAQs",
    placedOnce: true,
    removable: true,
    info: "Answer the questions your customers ask most, up to 25, with bold, italics, links and bulleted lists, in the order you choose. Publish each one or keep it as a draft. Tell us once where your FAQs should go, and we'll reply promptly by email with a mockup to approve.",
  },
];

// The shapes a staff profile's photo can be cropped to (Ability.frame), chosen once when Staff
// Profiles is added, as width / height.
export const FRAMES = {
  square: { label: "Square", aspect: 1 },
  portrait: { label: "Portrait (4:5)", aspect: 4 / 5 },
};

// Each word abilityPillLabel gives, with its pill's tone. A prompt takes the look of the state it
// stands for, so no new colours: "add ?" an added ability's plain white, "turn on ?" off's red.
export const ABILITY_PILL_TONES = {
  added: "plain",
  "add ?": "plain",
  live: "on",
  off: "red",
  "turn on ?": "red",
};

// A placement pill's tone: brass while requested, on once the administrator has set it live.
export function placementTone(placement) {
  return placement === "live" ? "on" : "brass";
}

// The website's ability of that kind, or undefined while it hasn't been added (or was removed).
// website: one from GET /api/siteOwner/websites or GET /api/admin/accounts.
export function findAbility(website, kind) {
  return website.abilities.find((ability) => ability.kind === kind);
}

// The catalog's entry for a kind.
export function abilityEntry(kind) {
  return ABILITY_KINDS.find((entry) => entry.kind === kind);
}

// The word on an ability's pill (docs/api.md → Notes, Abilities): its status, "added" or "live"
// (whether its code is wired into the client website), or "off" while live and turned off. Where
// its content goes is placement, shown in a pill of its own. With prompts (the site owner's
// Abilities aside), the pill also says what can be done next: "add ?" for an ability the website
// hasn't added (undefined), and "turn on ?" in place of "off". The admin can do neither, so the
// admin's list keeps "off".
export function abilityPillLabel(ability, { prompts = false } = {}) {
  if (!ability) return prompts ? "add ?" : null;
  if (ability.status === "live" && !ability.turnedOn) {
    return prompts ? "turn on ?" : "off";
  }
  return ability.status;
}

// An ability placed once (posts, staff profiles, FAQs) waits for its request form once the website has
// one of its items and the form was never sent (placement null). Once sent, the placement stays,
// whatever happens to the items: deleting every post never asks again, and the site owner changes
// it only through Edit placement. Posts backfilled live without a form (placement live) wait for
// nothing.
function abilityPending(website, kind) {
  const ability = findAbility(website, kind);
  if (!ability || website[kind].length === 0) return false;
  return ability.placement === null;
}

// The first request form still waiting to be sent: an ability placed once (abilityPending), or a
// gallery whose own form hasn't been sent (each gallery says where it goes). The dashboard shows
// the required request dialog for it, so it comes back after a reload until it is sent. Returns
// { website, ability }, { website, gallery } for a gallery, or null.
export function pendingRequest(websites) {
  for (const website of websites ?? []) {
    const entry = ABILITY_KINDS.find(
      ({ kind, placedOnce }) => placedOnce && abilityPending(website, kind),
    );
    if (entry) return { website, ability: findAbility(website, entry.kind) };
    const gallery = website.galleries.find(
      (summary) => summary.requestedAt === null,
    );
    if (gallery) return { website, gallery };
  }
  return null;
}

// The heading and message of the request form of an ability placed once, shared by the first form
// (the dashboard) and its edit (the Abilities aside), so both read the same.
export function abilityRequestCopy(website, kind) {
  return {
    heading: `Where should your ${abilityEntry(kind).noun} go?`,
    message: `Tell us where on ${website.websiteName} you'd like them to appear. We'll send you a mockup to approve before they go live.`,
  };
}

// The same for one gallery, which has its own place on the website: the first form (the
// dashboard) and its edit (the gallery page).
export function galleryRequestCopy(websiteName, gallery) {
  return {
    heading: `Where should ${gallery.galleryName} go?`,
    message: `Tell us where on ${websiteName} you'd like this gallery to appear. We'll send you a mockup to approve before it goes live.`,
  };
}
