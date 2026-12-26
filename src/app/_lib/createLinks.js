// createLinks: the site owner's Create links in the Navbar, each opening its form on /dashboard
// (?create=), and the websites each form offers, so a link and its form always agree.

import { abilityEntry, findAbility } from "./abilities";

// create: the ?create= value. kind: the ability a website needs; without one (a post), every website
// is offered. addLabel: for an ability that fills one section of a website, built once: the dashboard
// button that adds to it afterwards.
const CREATE_FORMS = [
  { create: "post", label: "Create a Post" },
  { create: "gallery", label: "Create a Gallery", kind: "galleries" },
  {
    create: "staffProfiles",
    label: "Create Staff Profiles",
    kind: "staffProfiles",
    addLabel: "Add a staff member",
  },
  {
    create: "faqs",
    label: "Create FAQs",
    kind: "faqs",
    addLabel: "Add an FAQ",
  },
];

function websitesWithAbility(websites, { kind }) {
  return websites.filter((website) => !kind || findAbility(website, kind));
}

export function isCreateForm(create) {
  return CREATE_FORMS.some((form) => form.create === create);
}

// The websites a form offers: the ones with its ability and, for a section, nothing in it yet.
export function websitesFor(websites, create) {
  const form = CREATE_FORMS.find((item) => item.create === create);
  return websitesWithAbility(websites, form).filter(
    (website) => !form.addLabel || website[form.kind].length === 0,
  );
}

// Why a section's link is greyed, once every website with the ability has its section; undefined
// while one can still be built, and for the other links.
function disabledNote(websites, form) {
  if (!form.addLabel || websitesFor(websites, form.create).length > 0) {
    return undefined;
  }
  const section = abilityEntry(form.kind).label;
  const built =
    websitesWithAbility(websites, form).length === 1
      ? `Your website already has its ${section} section.`
      : `Each of your websites with ${section} already has its section.`;
  return `${built} To add more, use "${form.addLabel}" on your dashboard.`;
}

// The Navbar's links, { label, href, disabledNote }: Create a Post always, each other once a website
// has its ability, greyed when it has a disabledNote.
export function createLinks(websites) {
  return CREATE_FORMS.filter(
    (form) => !form.kind || websitesWithAbility(websites, form).length > 0,
  ).map((form) => ({
    label: form.label,
    href: `/dashboard?create=${form.create}`,
    disabledNote: disabledNote(websites, form),
  }));
}
